
import DonationRequest from "./donationRequest.model.js";

// Get All Donation Requests
const getAllDonationRequests = async (query = {}) => {
  const {
    searchTerm,
    bloodGroup,
    status,
    requesterEmail,
    responderEmail,
    district,
    upazila,
  } = query;

  const filter = {};

  if (searchTerm) {
    filter.$or = [
      { requester: { $regex: searchTerm, $options: "i" } },
      { recipientName: { $regex: searchTerm, $options: "i" } },
      { hospitalName: { $regex: searchTerm, $options: "i" } },
      { hospitalAddress: { $regex: searchTerm, $options: "i" } },
      { recipientDistrict: { $regex: searchTerm, $options: "i" } },
      { recipientUpazila: { $regex: searchTerm, $options: "i" } },
    ];
  }

  if (bloodGroup) filter.bloodGroup = bloodGroup;
  if (status) filter.status = status;

  if (requesterEmail) {
    filter.requesterEmail = requesterEmail.trim().toLowerCase();
  }

  if (responderEmail) {
    filter.responderEmail = responderEmail.trim().toLowerCase();
  }

  if (district) filter.recipientDistrict = district;
  if (upazila) filter.recipientUpazila = upazila;

  return await DonationRequest.find(filter).sort({
    createdAt: -1,
  });
};

// Create Donation Request
const createDonationRequest = async (payload) => {
  return await DonationRequest.create(payload);
};

// Get Single Donation Request
const getDonationRequestById = async (id) => {
  const donationRequest = await DonationRequest.findById(id);

  if (!donationRequest) {
    throw new Error("Donation Request not found");
  }

  return donationRequest;
};

const ALLOWED_STATUS_TRANSITIONS = {
  pending: ["inprogress", "canceled"],
  inprogress: ["done", "canceled"],
  done: [],
  canceled: [],
};

// Update Donation Request Status
const updateDonationRequestStatus = async (
  id,
  status,
  responder = {}
) => {
  const { responderEmail, responderName } = responder;

  if (!Object.prototype.hasOwnProperty.call(ALLOWED_STATUS_TRANSITIONS, status)) {
    const error = new Error("Invalid donation request status.");
    error.statusCode = 400;
    throw error;
  }

  const existingRequest = await DonationRequest.findById(id);

  if (!existingRequest) {
    const error = new Error("Donation request not found.");
    error.statusCode = 404;
    throw error;
  }

  if (existingRequest.status === status) {
    return existingRequest;
  }

  const allowedNextStatuses =
    ALLOWED_STATUS_TRANSITIONS[existingRequest.status] ?? [];

  if (!allowedNextStatuses.includes(status)) {
    const error = new Error(
      `Cannot change donation request status from ${existingRequest.status} to ${status}.`
    );
    error.statusCode = 400;
    throw error;
  }

  const normalizedResponderEmail = responderEmail
    ? responderEmail.trim().toLowerCase()
    : "";

  const update = { status };

  if (existingRequest.status === "pending" && status === "inprogress") {
    if (!normalizedResponderEmail) {
      const error = new Error(
        "Responder email is required to respond to a request."
      );
      error.statusCode = 400;
      throw error;
    }

    if (
      normalizedResponderEmail ===
      existingRequest.requesterEmail.trim().toLowerCase()
    ) {
      const error = new Error(
        "You cannot respond to your own donation request."
      );
      error.statusCode = 400;
      throw error;
    }

    update.responderEmail = normalizedResponderEmail;

    if (responderName && responderName.trim()) {
      update.responderName = responderName.trim();
    }
  } else if (!(existingRequest.status === "pending" && status === "canceled")) {
    if (!existingRequest.responderEmail) {
      const error = new Error(
        "Only the donor who agreed to this request can update its status."
      );
      error.statusCode = 403;
      throw error;
    }

    if (
      !normalizedResponderEmail ||
      normalizedResponderEmail !== existingRequest.responderEmail
    ) {
      const error = new Error(
        "Only the donor who agreed to this request can update its status."
      );
      error.statusCode = 403;
      throw error;
    }
  }

  const updatedRequest = await DonationRequest.findOneAndUpdate(
    {
      _id: id,
    },
    {
      $set: update,
    },
    {
    returnDocument: "after" ,
      runValidators: true,
    }
  );

  if (!updatedRequest) {
    throw new Error("Donation request not found.");
  }

  return updatedRequest;
};

export const donationRequestService = {
  getAllDonationRequests,
  createDonationRequest,
  getDonationRequestById,
  updateDonationRequestStatus,
};
