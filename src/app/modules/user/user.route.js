import express from "express";
import { userController } from "./user.controller.js";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import { requireAdmin } from "../../middlewares/role.middleware.js";

const router = express.Router();

// Get all users
router.get("/", requireAuth, requireAdmin, userController.getAllUsers);

// Update a user's role
router.patch(
  "/:id/role",
  requireAuth,
  requireAdmin,
  userController.updateUserRole
);

// Block or unblock a user
router.patch(
  "/:id/status",
  requireAuth,
  requireAdmin,
  userController.updateUserStatus
);

export default router;
