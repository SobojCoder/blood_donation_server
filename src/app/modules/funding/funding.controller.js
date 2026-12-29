import {
  createFundingSession,
  getAllFundings,
  getMyFundings,
} from "./funding.service.js";

export const createFunding = async (req, res) => {
  try {
    const { amount } = req.body;

    const checkoutUrl = await createFundingSession(
      req.user,
      Number(amount)
    );

    res.status(200).json({
      success: true,
      url: checkoutUrl,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const getFundings = async (req, res) => {
  try {
    const data = await getAllFundings();

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to get funding records",
    });
  }
};

export const getMyFundingHistory = async (req, res) => {
  try {
    const data = await getMyFundings(req.user.email);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to get your funding history",
    });
  }
};