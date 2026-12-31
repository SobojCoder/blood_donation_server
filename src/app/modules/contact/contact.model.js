import mongoose from "mongoose";

export const CONTACT_SUBJECTS = [
  "Blood Donation",
  "Blood Request",
  "Become a Donor",
  "Partnership",
  "Other",
];

const contactMessageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Your name is required."],
      trim: true,
      maxlength: [120, "Name must be 120 characters or fewer."],
    },

    email: {
      type: String,
      required: [true, "Email address is required."],
      lowercase: true,
      trim: true,
      maxlength: [254, "Email address is too long."],
    },

    phone: {
      type: String,
      trim: true,
      default: "",
      maxlength: [30, "Phone number is too long."],
    },

    subject: {
      type: String,
      required: [true, "Please select a subject."],
      enum: {
        values: CONTACT_SUBJECTS,
        message: "Invalid contact subject.",
      },
    },

    message: {
      type: String,
      required: [true, "Please write a message."],
      trim: true,
      minlength: [5, "Message must be at least 5 characters."],
      maxlength: [2000, "Message must be 2000 characters or fewer."],
    },

    status: {
      type: String,
      enum: ["new", "read"],
      default: "new",
    },
  },
  {
    timestamps: true,
    collection: "contactMessages",
    versionKey: false,
  }
);

const ContactMessage =
  mongoose.models.ContactMessage ||
  mongoose.model("ContactMessage", contactMessageSchema);

export default ContactMessage;
