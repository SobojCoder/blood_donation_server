
import { donationRequestService } from "./donationRequest.service.js";

const getAllDonationRequests = async (req, res, next) => {
  try {
    const donations = await donationRequestService.getAllDonationRequests();

    res.status(200).json({
      success: true,
      message: "All Donation Requests",
      data: donations,
    });
  } catch (error) {
    next(error);
  }
};

const createDonationRequest = async (req, res, next) => {
  try {
    const donationRequest =
      await donationRequestService.createDonationRequest(req.body);

    res.status(201).json({
      success: true,
      message: "Donation Request created successfully",
      data: donationRequest,
    });
  } catch (error) {
    next(error);
  }
};

export const donationRequestController = {
  getAllDonationRequests,
  createDonationRequest,
};
