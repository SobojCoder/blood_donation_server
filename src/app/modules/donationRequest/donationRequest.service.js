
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

//

export const donationRequestService = {
  getAllDonationRequests,
  createDonationRequest,
};
