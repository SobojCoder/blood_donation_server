import mongoose from "mongoose";
import Funding from "./funding.model.js";
import stripe from "../../config/stripe.js";

// The Stripe account settles in USD, so the whole funding flow uses USD.
export const FUNDING_CURRENCY = "usd";
export const MIN_FUNDING_AMOUNT = 1;
export const MAX_FUNDING_AMOUNT = 1000000;

const createHttpError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getClientUrl = () =>
  (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, "");

export const validateFundingAmount = (rawAmount) => {
  if (typeof rawAmount !== "number" || !Number.isSafeInteger(rawAmount)) {
    throw createHttpError("Funding amount must be a whole number.", 400);
  }

  if (rawAmount < MIN_FUNDING_AMOUNT) {
    throw createHttpError(
      `Funding amount must be at least ${MIN_FUNDING_AMOUNT} ${FUNDING_CURRENCY.toUpperCase()}.`,
      400
    );
  }

  if (rawAmount > MAX_FUNDING_AMOUNT) {
    throw createHttpError(
      `Funding amount cannot exceed ${MAX_FUNDING_AMOUNT} ${FUNDING_CURRENCY.toUpperCase()}.`,
      400
    );
  }

  return rawAmount;
};

export const createFundingSession = async (user, rawAmount) => {
  const amount = validateFundingAmount(rawAmount);

  if (!user?.email) {
    throw createHttpError("Authentication required.", 401);
  }

  const donorEmail = user.email.trim().toLowerCase();
  const donorName = (user.name || donorEmail.split("@")[0]).trim();

  // Create the pending record first so the fundingId can be sent to Stripe.
  const funding = await Funding.create({
    donorName,
    donorEmail,
    amount,
    currency: FUNDING_CURRENCY,
    stripeSessionId: `pending-${new mongoose.Types.ObjectId().toString()}`,
    paymentStatus: "pending",
  });

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",

      customer_email: donorEmail,

      client_reference_id: funding._id.toString(),

      line_items: [
        {
          price_data: {
            currency: FUNDING_CURRENCY,
            product_data: {
              name: "Blood Donation Platform Funding",
            },
            unit_amount: amount * 100,
          },
          quantity: 1,
        },
      ],

      success_url: `${getClientUrl()}/funding/success?session_id={CHECKOUT_SESSION_ID}`,

      cancel_url: `${getClientUrl()}/funding/cancel`,

      // Keep the checkout presentment currency in USD instead of letting
      // Stripe Adaptive Pricing silently convert it to the buyer's local currency.
      adaptive_pricing: { enabled: false },

      metadata: {
        fundingId: funding._id.toString(),
      },
    });

    if (!session?.id || !session.url) {
      throw new Error("Stripe did not return a checkout URL.");
    }

    funding.stripeSessionId = session.id;
    await funding.save();

    return session.url;
  } catch (error) {
    await Funding.findByIdAndUpdate(funding._id, {
      paymentStatus: "failed",
    }).catch(() => {});

    const wrappedError = createHttpError(
      "Unable to initialize payment. Please try again.",
      502
    );
    wrappedError.cause = error;
    throw wrappedError;
  }
};

export const getAllFundings = async () => {
  return Funding.find({ paymentStatus: "paid" })
    .select("donorName amount currency paidAt createdAt")
    .sort({ paidAt: -1, createdAt: -1 });
};

export const getTotalFunding = async () => {
  const [result] = await Funding.aggregate([
    { $match: { paymentStatus: "paid" } },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);

  return {
    totalFunding: result?.total ?? 0,
    fundingCurrency: FUNDING_CURRENCY,
  };
};

export const getMyFundings = async (email) => {
  if (!email) {
    throw createHttpError("Authentication required.", 401);
  }

  return Funding.find({
    donorEmail: email.trim().toLowerCase(),
    paymentStatus: "paid",
  })
    .select(
      "donorName amount currency paymentStatus transactionId stripeSessionId paidAt createdAt"
    )
    .sort({ paidAt: -1, createdAt: -1 });
};

export const getFundingStatusForUser = async (email, sessionId) => {
  if (!email) {
    throw createHttpError("Authentication required.", 401);
  }

  if (typeof sessionId !== "string" || !sessionId.trim()) {
    throw createHttpError("Invalid payment session.", 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedSessionId = sessionId.trim();

  const funding = await Funding.findOne({
    donorEmail: normalizedEmail,
    stripeSessionId: normalizedSessionId,
  }).select("_id stripeSessionId paymentStatus");

  if (!funding) {
    throw createHttpError("Funding record not found.", 404);
  }

  // Reconcile pending records with Stripe in case the webhook is delayed.
  if (funding.paymentStatus === "pending") {
    try {
      const session = await stripe.checkout.sessions.retrieve(
        funding.stripeSessionId
      );

      if (session.payment_status === "paid") {
        await confirmFundingPayment(session);
      } else if (session.status === "expired") {
        await markFundingCheckoutStopped(session, "cancelled");
      }
    } catch (error) {
      console.error("Funding status reconciliation error:", error.message);
    }
  }

  const current = await Funding.findOne({
    donorEmail: normalizedEmail,
    stripeSessionId: normalizedSessionId,
  }).select("donorName amount currency paymentStatus paidAt");

  if (!current) {
    throw createHttpError("Funding record not found.", 404);
  }

  return {
    status: current.paymentStatus,
    donorName: current.donorName,
    amount: current.amount,
    currency: current.currency,
    paidAt: current.paidAt,
  };
};

export const confirmFundingPayment = async (session) => {
  // Never mark a record as paid unless Stripe confirms the payment.
  if (!session || session.payment_status !== "paid") {
    return false;
  }

  const fundingId = session.metadata?.fundingId;

  if (!fundingId || !mongoose.isValidObjectId(fundingId)) {
    throw new Error("Funding ID missing or invalid from Stripe metadata");
  }

  const funding = await Funding.findById(fundingId);

  if (!funding) {
    throw new Error("Funding record not found");
  }

  if (funding.stripeSessionId !== session.id) {
    throw new Error("Stripe session mismatch");
  }

  // Idempotent: repeated webhook deliveries or verification calls won't
  // create another record or overwrite the original confirmation.
  if (funding.paymentStatus === "paid") {
    return true;
  }

  if (
    session.currency &&
    session.currency.toLowerCase() !== funding.currency
  ) {
    throw new Error("Stripe currency mismatch");
  }

  if (
    typeof session.amount_total === "number" &&
    session.amount_total !== funding.amount * 100
  ) {
    throw new Error("Stripe amount mismatch");
  }

  const transactionId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id || null;

  const result = await Funding.updateOne(
    {
      _id: funding._id,
      stripeSessionId: session.id,
      paymentStatus: { $ne: "paid" },
    },
    {
      $set: {
        paymentStatus: "paid",
        transactionId,
        paidAt: new Date(),
      },
    }
  );

  if (result.modifiedCount === 0) {
    const current = await Funding.findById(funding._id).select(
      "paymentStatus"
    );

    if (current?.paymentStatus === "paid") {
      return true;
    }

    throw new Error("Failed to confirm funding payment");
  }

  return true;
};

export const markFundingCheckoutStopped = async (session, status) => {
  if (!session?.id) {
    return false;
  }

  if (!["failed", "cancelled"].includes(status)) {
    throw new Error("Invalid funding status");
  }

  const filter = {
    stripeSessionId: session.id,
    paymentStatus: { $ne: "paid" },
  };

  if (
    session.metadata?.fundingId &&
    mongoose.isValidObjectId(session.metadata.fundingId)
  ) {
    filter._id = session.metadata.fundingId;
  }

  const result = await Funding.updateOne(filter, {
    $set: { paymentStatus: status },
  });

  return result.modifiedCount > 0;
};
