import {
  createFundingSession,
  getAllFundings,
  getFundingStatusForUser,
  getMyFundings,
} from "./funding.service.js";

const handleFundingError = (res, error, fallbackMessage) => {
  const statusCode = error.statusCode || 500;

  if (statusCode >= 500) {
    console.error("Funding error:", error.cause?.message || error.message);
  }

  return res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500 && !error.statusCode
        ? fallbackMessage
        : error.message || fallbackMessage,
  });
};

export const createFunding = async (req, res) => {
  try {
    const checkoutUrl = await createFundingSession(
      req.user,
      req.body?.amount
    );

    return res.status(200).json({
      success: true,
      url: checkoutUrl,
    });
  } catch (error) {
    return handleFundingError(
      res,
      error,
      "Unable to initialize payment. Please try again."
    );
  }
};

export const getFundings = async (req, res) => {
  try {
    const data = await getAllFundings();

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Funding list error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to get funding records",
    });
  }
};

export const getMyFundingHistory = async (req, res) => {
  try {
    const data = await getMyFundings(req.user?.email);

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return handleFundingError(
      res,
      error,
      "Failed to get your funding history"
    );
  }
};

export const getFundingStatus = async (req, res) => {
  try {
    const data = await getFundingStatusForUser(
      req.user?.email,
      req.params.sessionId
    );

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return handleFundingError(
      res,
      error,
      "Failed to verify payment status"
    );
  }
};
