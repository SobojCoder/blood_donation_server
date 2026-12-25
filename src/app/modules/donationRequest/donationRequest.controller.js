
import { donationRequestService } from "./donationRequest.service.js";


// Get All Donation Requests

const getAllDonationRequests = async (req, res) => {
  try {
    const result = await donationRequestService.getAllDonationRequests(
      req.query
    );

    res.status(200).json({
      success: true,
      message: "All Donation Requests",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



//create donation request
const createDonationRequest = async (req, res, next) => {
  try {
    const safePayload = { ...req.body };

    // Ownership and initial status are determined on the server.
    delete safePayload.requester;
    delete safePayload.requesterEmail;
    delete safePayload.responderEmail;
    delete safePayload.responderName;
    delete safePayload.status;

    const donationRequest =
      await donationRequestService.createDonationRequest({
        ...safePayload,
        requester: req.user.name,
        requesterEmail: req.user.email,
      });

    res.status(201).json({
      success: true,
      message: "Donation Request created successfully",
      data: donationRequest,
    });
  } catch (error) {
    next(error);
  }
};

// get single donation request by id
const getDonationRequestById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result =
      await donationRequestService.getDonationRequestById(id);

    res.status(200).json({
      success: true,
      message: "Donation Request found",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

//update donation request status by id
const updateDonationRequestStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "pending",
      "inprogress",
      "done",
      "canceled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid donation request status.",
      });
    }

    const result =
      await donationRequestService.updateDonationRequestStatus(
        id,
        status,
        {
      email: req.user.email,
      name: req.user.name,
      role: req.user.role,
    }
      );

    res.status(200).json({
      success: true,
      message: "Donation request status updated successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Update Donation Request
const updateDonationRequest = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await donationRequestService.updateDonationRequest(
      id,
      req.body,
      {
        email: req.user.email,
        role: req.user.role,
      }
    );

    res.status(200).json({
      success: true,
      message: "Donation request updated successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Permanently Delete Donation Request
const deleteDonationRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    console.log("role", req.user.role);

    const result = await donationRequestService.deleteDonationRequest(
      id,
      {
        role: req.user.role,
      }
    );

    res.status(200).json({
      success: true,
      message: "Donation request permanently deleted.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const donationRequestController = {
  getAllDonationRequests,
  createDonationRequest,
  getDonationRequestById,
  updateDonationRequest,
  updateDonationRequestStatus,
  deleteDonationRequest
};

