import express from "express";
import { donationRequestController } from "./donationRequest.controller.js";
import requireAuth from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/", donationRequestController.getAllDonationRequests);
router.post("/", requireAuth, donationRequestController.createDonationRequest);
router.get("/:id", donationRequestController.getDonationRequestById);
router.patch(
  "/:id/status",
  requireAuth,
  donationRequestController.updateDonationRequestStatus,
);

export default router;
