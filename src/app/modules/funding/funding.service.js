import Funding from "./funding.model.js";
import stripe from "../../config/stripe.js";

export const createFundingSession = async (user, amount) => {
  if (!Number.isInteger(amount) || amount < 1) {
    throw new Error("Invalid funding amount");
  }

  const funding = await Funding.create({
    donorName: user.name,
    donorEmail: user.email,
    amount,
    currency: "usd",
    stripeSessionId: `pending-${Date.now()}-${Math.random()}`,
    paymentStatus: "pending",
  });

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",

      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "Blood Donation Platform Funding",
            },
            unit_amount: amount * 100,
          },
          quantity: 1,
        },
      ],

      success_url:
        `${process.env.CLIENT_URL}/funding/success?session_id={CHECKOUT_SESSION_ID}`,

      cancel_url:
        `${process.env.CLIENT_URL}/funding/cancel`,

      metadata: {
        fundingId: funding._id.toString(),
      },
    });

    funding.stripeSessionId = session.id;
    await funding.save();

    return session.url;
  } catch (error) {
    await Funding.findByIdAndUpdate(funding._id, {
      paymentStatus: "failed",
    });

    throw error;
  }
};

export const getAllFundings = async () => {
  return Funding.find({ paymentStatus: "paid" })
    .select("donorName amount currency paidAt createdAt")
    .sort({ paidAt: -1 });
};

export const getMyFundings = async (email) => {
  return Funding.find({
    donorEmail: email,
    paymentStatus: "paid",
  }).sort({ paidAt: -1 });
};

export const confirmFundingPayment = async (session) => {
  if (session.payment_status !== "paid") return;

  const fundingId = session.metadata?.fundingId;

  if (!fundingId) {
    throw new Error("Funding ID missing from Stripe metadata");
  }

  const funding = await Funding.findById(fundingId);

  if (!funding) {
    throw new Error("Funding record not found");
  }

  if (funding.stripeSessionId !== session.id) {
    throw new Error("Stripe session mismatch");
  }

  // Idempotent update: repeated webhook won't create another record.
  if (funding.paymentStatus === "paid") return;

  funding.paymentStatus = "paid";
  funding.transactionId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id || null;
  funding.paidAt = new Date();

  await funding.save();
};