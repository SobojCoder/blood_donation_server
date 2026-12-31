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

    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Could not verify authentication.",
    });
  }
};

export { requireAuth };
export default requireAuth;
