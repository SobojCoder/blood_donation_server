import express from "express";
import { contactController } from "./contact.controller.js";

const router = express.Router();

// Submit a contact message (public)
router.post("/", contactController.createContactMessage);

export default router;
