import { userService } from "./user.service.js";

// Get All Users
const getAllUsers = async (req, res, next) => {
  try {
    const result = await userService.getAllUsers(req.query);

    res.status(200).json({
      success: true,
      message: "Users fetched successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Update User Role
const updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body || {};

    const result = await userService.updateUserRole(id, role, {
      email: req.user.email,
    });

    res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Update User Status
const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    const result = await userService.updateUserStatus(id, status, {
      email: req.user.email,
    });

    res.status(200).json({
      success: true,
      message: "User status updated successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const userController = {
  getAllUsers,
  updateUserRole,
  updateUserStatus,
};
