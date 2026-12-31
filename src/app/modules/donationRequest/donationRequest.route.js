import express from "express";
import { donationRequestController } from "./donationRequest.controller.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { requireAdmin } from "../../middlewares/role.middleware.js";
import { requireActiveUser } from "../../middlewares/userStatus.middleware.js";

const router = express.Router();

// Get all donation requests
router.get("/", donationRequestController.getAllDonationRequests);

// Create donation request
router.post(
  "/",
  requireAuth,
  requireActiveUser,
  donationRequestController.createDonationRequest
);

// Update donation request status
router.patch(
  "/:id/status",
  requireAuth,
  donationRequestController.updateDonationRequestStatus
);

// Edit donation request
router.patch(
  "/:id",
  requireAuth,
  donationRequestController.updateDonationRequest
);

// Permanently delete donation request
router.delete(
  "/:id",
  requireAuth,
  requireAdmin,
  donationRequestController.deleteDonationRequest
);

// Get single donation request
router.get("/:id", donationRequestController.getDonationRequestById);

export default router;