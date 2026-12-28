import { userService } from "../modules/user/user.service.js";

const requireAuth = async (req, res, next) => {
  try {
    const cookieHeader = req.headers.cookie;

    if (!cookieHeader) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const authBaseUrl = (
      process.env.BETTER_AUTH_URL || "http://localhost:3000"
    ).replace(/\/$/, "");

    const sessionResponse = await fetch(
      `${authBaseUrl}/api/auth/get-session`,
      {
        method: "GET",
        headers: {
          cookie: cookieHeader,
        },
      }
    );

    if (!sessionResponse.ok) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired session.",
      });
    }

    const sessionData = await sessionResponse.json();

    if (!sessionData?.user?.email) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

   req.user = {
  email: sessionData.user.email.trim().toLowerCase(),
  name: (sessionData.user.name || sessionData.user.email).trim(),
  role: sessionData.user.role,
};

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Could not verify authentication.",
    });
  }
};

// Allow only admins to access the route.
const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required.",
    });
  }

  next();
};

// Prevent blocked users from creating new donation requests.
const requireActiveUser = async (req, res, next) => {
  try {
    const blocked = await userService.isUserBlocked(req.user?.email);

    if (blocked) {
      return res.status(403).json({
        success: false,
        message:
          "Your account is blocked. You cannot create a new donation request. Please contact an administrator.",
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

export { requireAdmin, requireActiveUser };
export default requireAuth;
