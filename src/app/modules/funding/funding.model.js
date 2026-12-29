import mongoose from "mongoose";

const fundingSchema = new mongoose.Schema(
  {
    donorName: {
      type: String,
      required: true,
    },

    donorEmail: {
      type: String,
      required: true,
      lowercase: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 1,
    },

    currency: {
      type: String,
      default: "usd",
    },

    stripeSessionId: {
      type: String,
      required: true,
      unique: true,
    },

    transactionId: {
      type: String,
      default: null,
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "cancelled"],
      default: "pending",
    },

    paidAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const Funding = mongoose.model("Funding", fundingSchema);

export default Funding;