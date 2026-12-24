
import mongoose from "mongoose";

const donationRequestSchema = new mongoose.Schema(
  {
    requester: {
      type: String,
      required: [true, "Requester name is required"],
      trim: true,
    },

    requesterEmail: {
      type: String,
      required: [true, "Requester email is required"],
      lowercase: true,
      trim: true,
    },

    responderEmail: {
      type: String,
      lowercase: true,
      trim: true,
      default: null,
    },

    responderName: {
      type: String,
      trim: true,
      default: "",
    },

    recipientName: {
      type: String,
      required: [true, "Recipient name is required"],
      trim: true,
    },

    recipientDistrict: {
      type: String,
      required: [true, "Recipient district is required"],
    },

    recipientUpazila: {
      type: String,
      required: [true, "Recipient upazila is required"],
    },

    hospitalName: {
      type: String,
      required: [true, "Hospital name is required"],
      trim: true,
    },

    hospitalAddress: {
      type: String,
      required: [true, "Hospital address is required"],
      trim: true,
    },

    bloodGroup: {
      type: String,
      required: [true, "Blood group is required"],
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
    },

    donationDate: {
      type: Date,
      required: [true, "Donation date is required"],
    },

    donationTime: {
      type: String,
      required: [true, "Donation time is required"],
    },

    requestMessage: {
      type: String,
      trim: true,
      default: "",
    },

    status: {
      type: String,
      enum: ["pending", "inprogress", "done", "canceled"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

const DonationRequest = mongoose.model(
  "DonationRequest",
  donationRequestSchema,
  "donationRequests"
);

export default DonationRequest;
