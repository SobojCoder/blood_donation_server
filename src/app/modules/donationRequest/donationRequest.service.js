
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
  inprogress: ["done", "pending", "canceled"],
  done: [],
  canceled: [],
};

const normalizeEmail = (email = "") => email.trim().toLowerCase();

// Update Donation Request Status
const updateDonationRequestStatus = async (
  id,
  status,
  actor = {}
) => {
  const actorEmail = normalizeEmail(actor.email || "");
  const actorName = (actor.name || "").trim();

  if (!actorEmail) {
    const error = new Error("Authentication required.");
    error.statusCode = 401;
    throw error;
  }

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

  // Admin can update any request to any valid status.
  if (actor.role === "admin") {
    return await DonationRequest.findByIdAndUpdate(
      id,
      { $set: { status } },
      {
        new: true,
        runValidators: true,
      }
    );
  }

  const currentStatus = existingRequest.status;
  const allowedNextStatuses =
    ALLOWED_STATUS_TRANSITIONS[currentStatus] ?? [];

  if (!allowedNextStatuses.includes(status)) {
    const error = new Error(
      `Cannot change donation request status from ${currentStatus} to ${status}.`
    );
    error.statusCode = 400;
    throw error;
  }

  const requesterEmail = normalizeEmail(existingRequest.requesterEmail);
  const acceptedDonorEmail = normalizeEmail(
    existingRequest.responderEmail || ""
  );
  const isRequester = actorEmail === requesterEmail;
  const isAcceptedDonor =
    Boolean(acceptedDonorEmail) && acceptedDonorEmail === actorEmail;

  let updateFields = { status };
  let updateFilter = { _id: id, status: currentStatus };

  if (currentStatus === "pending" && status === "inprogress") {
    if (isRequester) {
      const error = new Error(
        "You cannot respond to your own donation request."
      );
      error.statusCode = 403;
      throw error;
    }

    // Atomic conditional update prevents two donors from accepting the same request.
    updateFilter = {
      _id: id,
      status: "pending",
      responderEmail: null,
    };
    updateFields = {
      status: "inprogress",
      responderEmail: actorEmail,
      responderName: actorName,
    };
  } else if (currentStatus === "inprogress" && status === "done") {
    if (!isAcceptedDonor && !isRequester) {
      const error = new Error(
        "Only the requester or the donor who agreed to this request can mark it as done."
      );
      error.statusCode = 403;
      throw error;
    }

    updateFilter = isAcceptedDonor
      ? {
          _id: id,
          status: "inprogress",
          responderEmail: acceptedDonorEmail,
        }
      : {
          _id: id,
          status: "inprogress",
          requesterEmail,
        };
    updateFields = { status: "done" };
  } else if (currentStatus === "inprogress" && status === "pending") {
    if (!isAcceptedDonor) {
      const error = new Error(
        "Only the donor who agreed to this request can cancel their commitment."
      );
      error.statusCode = 403;
      throw error;
    }

    updateFilter = {
      _id: id,
      status: "inprogress",
      responderEmail: acceptedDonorEmail,
    };
    updateFields = {
      status: "pending",
      responderEmail: null,
      responderName: "",
    };
  } else if (currentStatus === "inprogress" && status === "canceled") {
    if (!isRequester) {
      const error = new Error(
        "Only the original requester can cancel this donation request."
      );
      error.statusCode = 403;
      throw error;
    }

    updateFilter = {
      _id: id,
      status: "inprogress",
      requesterEmail,
    };
    updateFields = { status: "canceled" };
  } else if (currentStatus === "pending" && status === "canceled") {
    if (!isRequester) {
      const error = new Error(
        "Only the original requester can cancel this request."
      );
      error.statusCode = 403;
      throw error;
    }

    updateFilter = {
      _id: id,
      status: "pending",
      requesterEmail,
    };
    updateFields = { status: "canceled" };
  }

  const updatedRequest = await DonationRequest.findOneAndUpdate(
    updateFilter,
    {
      $set: updateFields,
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!updatedRequest) {
    const latestRequest = await DonationRequest.findById(id);

    if (!latestRequest) {
      const error = new Error("Donation request not found.");
      error.statusCode = 404;
      throw error;
    }

    const error = new Error(
      currentStatus === "pending" && status === "inprogress"
        ? "This donation request is no longer available. Another donor may have already accepted it."
        : "Donation request was updated by another action. Please refresh and try again."
    );
    error.statusCode = 409;
    throw error;
  }

  return updatedRequest;
};


// Update Donation Request
const updateDonationRequest = async (id, payload, actor = {}) => {
  const actorEmail = normalizeEmail(actor.email || "");

  if (!actorEmail) {
    const error = new Error("Authentication required.");
    error.statusCode = 401;
    throw error;
  }

  const existingRequest = await DonationRequest.findById(id);

  if (!existingRequest) {
    const error = new Error("Donation request not found.");
    error.statusCode = 404;
    throw error;
  }

  // Only the requester can edit their own donation request.
  if (normalizeEmail(existingRequest.requesterEmail) !== actorEmail) {
    const error = new Error(
      "You can only edit your own donation request."
    );
    error.statusCode = 403;
    throw error;
  }

  const allowedFields = [
    "recipientName",
    "recipientDistrict",
    "recipientUpazila",
    "hospitalName",
    "hospitalAddress",
    "bloodGroup",
    "donationDate",
    "donationTime",
    "requestMessage",
  ];

  const updateData = {};

  allowedFields.forEach((field) => {
    if (payload[field] !== undefined) {
      updateData[field] = payload[field];
    }
  });

  return await DonationRequest.findByIdAndUpdate(
    id,
    { $set: updateData },
    {
      new: true,
      runValidators: true,
    }
  );
};

// Permanently Delete Donation Request
const deleteDonationRequest = async (id, actor = {}) => {
  const actorEmail = normalizeEmail(actor.email || "");

  if (!actorEmail) {
    const error = new Error("Authentication required.");
    error.statusCode = 401;
    throw error;
  }

  const existingRequest = await DonationRequest.findById(id);

  if (!existingRequest) {
    const error = new Error("Donation request not found.");
    error.statusCode = 404;
    throw error;
  }

  const isAdmin = actor.role === "admin";
  const isOwner =
    normalizeEmail(existingRequest.requesterEmail) === actorEmail;

  if (!isAdmin && !isOwner) {
    const error = new Error(
      "You can only delete your own donation requests."
    );
    error.statusCode = 403;
    throw error;
  }

  const deletedRequest = await DonationRequest.findByIdAndDelete(id);

  if (!deletedRequest) {
    const error = new Error("Donation request not found.");
    error.statusCode = 404;
    throw error;
  }

  return deletedRequest;
};

// Count all donation requests
const getDonationRequestCount = async () => {
  return await DonationRequest.countDocuments();
};

export const donationRequestService = {
  getAllDonationRequests,
  createDonationRequest,
  getDonationRequestById,
  updateDonationRequest,
  updateDonationRequestStatus,
  deleteDonationRequest,
  getDonationRequestCount,
};
