import stripe from "../../config/stripe.js";
import {
  confirmFundingPayment,
  markFundingCheckoutStopped,
} from "./funding.service.js";

export const stripeWebhook = async (req, res) => {
  const signature = req.headers["stripe-signature"];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error("STRIPE_WEBHOOK_SECRET is missing from environment variables.");
    return res.status(500).json({
      message: "Webhook configuration error",
    });
  }

  if (!signature || typeof signature !== "string") {
    return res.status(400).json({
      message: "Missing Stripe signature",
    });
  }

  if (!Buffer.isBuffer(req.body)) {
    return res.status(400).json({
      message: "Invalid webhook payload",
    });
  }

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      webhookSecret
    );
  } catch (error) {
    return res.status(400).json({
      message: `Webhook Error: ${error.message}`,
    });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await confirmFundingPayment(event.data.object);
        break;

      case "checkout.session.async_payment_failed":
        await markFundingCheckoutStopped(event.data.object, "failed");
        break;

      case "checkout.session.expired":
        await markFundingCheckoutStopped(event.data.object, "cancelled");
        break;

      default:
        break;
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    console.error("Funding webhook error:", error.message);

    return res.status(500).json({
      message: "Webhook processing failed",
    });
  }
};
