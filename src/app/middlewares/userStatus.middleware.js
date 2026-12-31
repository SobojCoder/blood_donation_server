import { userService } from "../modules/user/user.service.js";

// Prevent blocked users from creating or modifying donation requests.
const requireActiveUser = async (req, res, next) => {
  try {
    const blocked = await userService.isUserBlocked(req.user?.email);

    if (blocked) {
      return res.status(403).json({
        success: false,
        message:
          "Your account is blocked. You cannot perform this action. Please contact an administrator.",
      });
    }

    return next();
  } catch (error) {
    return next(error);
  }
};

export { requireActiveUser };
export default requireActiveUser;
