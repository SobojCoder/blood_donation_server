import { Router } from "express";
import donationRequestRouter from "../modules/donationRequest/donationRequest.route.js";
import statsRouter from "../modules/stats/stats.route.js";
import userRouter from "../modules/user/user.route.js";

const router = Router();

const moduleRoutes = [
  {
    path: "/donation-requests",
    route: donationRequestRouter,
  },
  {
    path: "/users",
    route: userRouter,
  },
  {
    path: "/stats",
    route: statsRouter,
  },
];

moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});

export default router;