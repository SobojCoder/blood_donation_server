import express from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { getStats } from "./stats.controller.js";

const router = express.Router();

// Get platform statistics for admin and volunteer dashboards
router.get("/", requireAuth, getStats);

export default router;
