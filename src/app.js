import express from "express";
import cors from "cors";
import router from "./app/routes/index.js";
import GlobalErrorHandler from "./app/middlewares/globalErrorHander.js";
import { stripeWebhook } from "./app/modules/funding/funding.webhook.js";
import fundingRoutes from "./app/modules/funding/funding.route.js";

const app = express();

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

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