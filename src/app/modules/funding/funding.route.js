import express from "express";

import {
  createFunding,
  getFundingStatus,
  getFundings,
  getMyFundingHistory,
} from "./funding.controller.js";

import { requireAuth } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// Public list of successful (paid) funding records
router.get("/", getFundings);

// Start a Stripe Checkout Session
router.post("/create-checkout-session", requireAuth, createFunding);

// Authenticated user's successful funding history
router.get("/my-fundings", requireAuth, getMyFundingHistory);

// Verify a Checkout Session status for the authenticated donor
router.get("/session/:sessionId", requireAuth, getFundingStatus);

export default router;
