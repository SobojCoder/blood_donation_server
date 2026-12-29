import express from "express";

import {
  createFunding,
  getFundings,
  getMyFundingHistory,
} from "./funding.controller.js";

import { checkAuthenticetedUser } from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/", getFundings);

router.post(
  "/create-checkout-session",
  checkAuthenticetedUser,
  createFunding
);

router.get(
  "/my-fundings",
  checkAuthenticetedUser,
  getMyFundingHistory
);

export default router;