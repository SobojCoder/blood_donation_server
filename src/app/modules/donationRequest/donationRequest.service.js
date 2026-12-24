import DonationRequest from "./donationRequest.model.js";


const getAllDonationRequests = async (query) => {
  const { searchTerm, bloodGroup, status, district, upazila } = query;

  const filter = {};

  // Search functionality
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
if (district) filter.recipientDistrict = district;
if (upazila) filter.recipientUpazila = upazila;

  const donations = await DonationRequest.find(filter).sort({
    createdAt: -1,
  });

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
