import mongoose from "mongoose";
import User, { USER_ROLES, USER_STATUSES } from "./user.model.js";

const normalizeEmail = (email = "") => String(email).trim().toLowerCase();

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const normalizeRole = (role) =>
  USER_ROLES.includes(role) ? role : "donor";

const normalizeStatus = (status) =>
  USER_STATUSES.includes(status) ? status : "active";

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const formatUser = (user) => ({
  _id: String(user._id),
  name: user.name ?? "",
  email: user.email ?? "",
  image: user.image ?? null,
  role: normalizeRole(user.role),
  status: normalizeStatus(user.status),
  bloodGroup: user.bloodGroup ?? "",
  district: user.district ?? "",
  upazila: user.upazila ?? "",
  createdAt: user.createdAt ?? null,
  updatedAt: user.updatedAt ?? null,
});

const validateUserId = (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw createError("Invalid user ID.", 400);
  }
};

// Get All Users
const getAllUsers = async (query = {}) => {
  const { searchTerm, role, status } = query;

  if (searchTerm !== undefined && typeof searchTerm !== "string") {
    throw createError("Invalid search term.", 400);
  }

  if (role !== undefined && role !== "" && !USER_ROLES.includes(role)) {
    throw createError(
      "Invalid role filter. Allowed roles are donor, admin, and volunteer.",
      400
    );
  }

  if (
    status !== undefined &&
    status !== "" &&
    !USER_STATUSES.includes(status)
  ) {
    throw createError(
      "Invalid status filter. Allowed statuses are active and blocked.",
      400
    );
  }

  const conditions = [];
  const term = searchTerm?.trim();

  if (term) {
    const regex = new RegExp(escapeRegex(term), "i");
    conditions.push({
      $or: [{ name: regex }, { email: regex }],
    });
  }

  if (role) {
    // Older accounts created before the role field existed default to donor.
    conditions.push(
      role === "donor"
        ? {
            $or: [
              { role: "donor" },
              { role: { $exists: false } },
              { role: null },
              { role: "" },
            ],
          }
        : { role }
    );
  }

  if (status) {
    // Older accounts created before the status field existed default to active.
    conditions.push(
      status === "active"
        ? {
            $or: [
              { status: "active" },
              { status: { $exists: false } },
              { status: null },
              { status: "" },
            ],
          }
        : { status: "blocked" }
    );
  }

  const filter = conditions.length ? { $and: conditions } : {};
  const users = await User.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .lean();

  return users.map(formatUser);
};

// Get the most recently registered users for dashboard overviews.
const getRecentUsers = async (limit = 4) => {
  const parsedLimit = Number(limit);
  const safeLimit = Number.isFinite(parsedLimit)
    ? Math.min(Math.max(Math.trunc(parsedLimit), 1), 10)
    : 4;

  const users = await User.find({})
    .sort({ createdAt: -1, _id: -1 })
    .limit(safeLimit)
    .lean();

  return users.map(formatUser);
};

// Count all registered users and donor accounts.
const getUserCounts = async () => {
  const [totalUsers, totalDonors] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({
      $or: [
        { role: "donor" },
        { role: { $exists: false } },
        { role: null },
        { role: "" },
      ],
    }),
  ]);

  return { totalUsers, totalDonors };
};

// Check whether a user is blocked (used to restrict creating donation requests).
const isUserBlocked = async (email) => {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) return false;

  const user = await User.findOne(
    { email: normalizedEmail },
    { status: 1 }
  ).lean();

  if (!user) return false;

  return normalizeStatus(user.status) === "blocked";
};

// Update User Role
const updateUserRole = async (id, role, actor = {}) => {
  validateUserId(id);

  if (typeof role !== "string" || !USER_ROLES.includes(role)) {
    throw createError(
      "Invalid role. Allowed roles are donor, admin, and volunteer.",
      400
    );
  }

  const existingUser = await User.findById(id).lean();

  if (!existingUser) {
    throw createError("User not found.", 404);
  }

  if (normalizeEmail(existingUser.email) === normalizeEmail(actor.email)) {
    throw createError("You cannot change your own role.", 403);
  }

  const updatedUser = await User.findByIdAndUpdate(
    id,
    { $set: { role } },
    {
      new: true,
      runValidators: true,
    }
  ).lean();

  return formatUser(updatedUser);
};

// Update User Status
const updateUserStatus = async (id, status, actor = {}) => {
  validateUserId(id);

  if (typeof status !== "string" || !USER_STATUSES.includes(status)) {
    throw createError(
      "Invalid status. Allowed statuses are active and blocked.",
      400
    );
  }

  const existingUser = await User.findById(id).lean();

  if (!existingUser) {
    throw createError("User not found.", 404);
  }

  if (normalizeEmail(existingUser.email) === normalizeEmail(actor.email)) {
    throw createError("You cannot change your own account status.", 403);
  }

  const updatedUser = await User.findByIdAndUpdate(
    id,
    { $set: { status } },
    {
      new: true,
      runValidators: true,
    }
  ).lean();

  return formatUser(updatedUser);
};

export const userService = {
  getAllUsers,
  getRecentUsers,
  getUserCounts,
  isUserBlocked,
  updateUserRole,
  updateUserStatus,
};
