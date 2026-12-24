import express from "express";
import { donationRequestController } from "./donationRequest.controller.js";

const router = express.Router();

router.get("/", donationRequestController.getAllDonationRequests);
router.post("/", donationRequestController.createDonationRequest);
router.get("/:id", donationRequestController.getDonationRequestById);

export default router;