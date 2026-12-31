import express from "express";
import cors from "cors";
import router from "./app/routes/index.js";
import GlobalErrorHandler from "./app/middlewares/globalErrorHander.js";
import { stripeWebhook } from "./app/modules/funding/funding.webhook.js";
import fundingRoutes from "./app/modules/funding/funding.route.js";
import connectDB from "./app/config/db.js";

const app = express();

const clientOrigin = (process.env.CLIENT_URL || "http://localhost:3000")
  .trim()
  .replace(/\/$/, "");

// Middleware
app.use(
  cors({
    origin: clientOrigin,
    credentials: true,
  })
);

// Ensure MongoDB is connected before any API route runs. This is required on
// serverless hosts (Vercel) where the long-lived server startup does not run.
app.use("/api/v1", async (req, res, next) => {
  try {
    await connectDB();
    return next();
  } catch (error) {
    return next(error);
  }
});

// Stripe webhook must be before express.json()
app.post(
  "/api/v1/funding/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhook
);

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

app.use("/api/v1/funding", fundingRoutes);

app.use("/api/v1", router);


// Test API
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Blood Donation Server is Running",
  });
});


// Global Error Handler
app.use(GlobalErrorHandler);

// Not Found Route
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API Route Not Found",
  });
});

export default app;