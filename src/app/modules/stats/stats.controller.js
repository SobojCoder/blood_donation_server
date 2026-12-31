import { getDashboardStats } from "./stats.service.js";

const ALLOWED_ROLES = new Set(["admin", "volunteer"]);

export const getStats = async (req, res, next) => {
  try {
    if (!ALLOWED_ROLES.has(req.user?.role)) {
      return res.status(403).json({
        success: false,
        message: "Admin or volunteer access required.",
      });
    }

    const data = await getDashboardStats();

    return res.status(200).json({
      success: true,
      message: "Dashboard statistics fetched successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};
