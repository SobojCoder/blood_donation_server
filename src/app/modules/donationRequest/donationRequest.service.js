import DonationRequest from "./donationRequest.model.js";

// Get All Donation Requests
const getAllDonationRequests = async () => {
  const donations = await DonationRequest.find();
  return donations;
};

// Create Donation Request
const createDonationRequest = async (payload) => {
  const newDonationRequest = await DonationRequest.create(payload);
  return newDonationRequest;
};

// get single donation request by id
const getDonationRequestById = async (id) => {
  const donationRequest = await DonationRequest.findById(id);

  if (!donationRequest) {
    throw new Error("Donation Request not found");
  }

  return donationRequest;
};

export const donationRequestService = {
  getAllDonationRequests,
  createDonationRequest,
  getDonationRequestById,
};
