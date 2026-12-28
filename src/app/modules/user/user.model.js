import mongoose from "mongoose";

export const USER_ROLES = ["donor", "admin", "volunteer"];
export const USER_STATUSES = ["active", "blocked"];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      lowercase: true,
      trim: true,
    },

    emailVerified: {
      type: Boolean,
      default: false,
    },

    image: {
      type: String,
      default: null,
    },

    role: {
      type: String,
      enum: USER_ROLES,
      default: "donor",
    },

    status: {
      type: String,
      enum: USER_STATUSES,
      default: "active",
    },

    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
    },

    district: {
      type: String,
      trim: true,
    },

    upazila: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: "user",
    versionKey: false,
  }
);

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
