import express from "express";
import { donationRequestController } from "./donationRequest.controller.js";

const router = express.Router();

router.get("/", donationRequestController.getAllDonationRequests);
router.post("/", donationRequestController.createDonationRequest);
router.get("/:id", donationRequestController.getDonationRequestById);
router.patch(
  "/:id/status",
  donationRequestController.updateDonationRequestStatus,
);

export default router;
