import { Router } from "express";
import donationRequestRouter from "../modules/donationRequest/donationRequest.route.js";

const router = Router();

const moduleRoutes = [
  {
    path: "/donation-requests",
    route: donationRequestRouter,
  },
];

moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});

export default router;