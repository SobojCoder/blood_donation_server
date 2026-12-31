
export const verifyRole = (roles = []) => {
  return (req, res, next) => {
    const userRole = String(
      req.user?.accountType || req.user?.role || ""
    ).toLowerCase();

    const allowedRoles = roles.map((role) =>
      String(role).toLowerCase()
    );

    if (allowedRoles.includes(userRole)) {
      return next();
    }

    return res.status(403).send({
      success: false,
      message: "Forbidden: Insufficient role",
      userRole,
      allowedRoles,
    });
  };
};
