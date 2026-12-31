import { userService } from "../modules/user/user.service.js";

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

    return next();
  } catch (error) {
    return next(error);
  }
};

export { requireActiveUser };
export default requireActiveUser;
