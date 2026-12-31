import { donationRequestService } from "../donationRequest/donationRequest.service.js";
import { getTotalFunding } from "../funding/funding.service.js";
import { userService } from "../user/user.service.js";

export const getDashboardStats = async () => {
  const [userCounts, recentUsers, totalDonationRequests, funding] =
    await Promise.all([
      userService.getUserCounts(),
      userService.getRecentUsers(4),
      donationRequestService.getDonationRequestCount(),
      getTotalFunding(),
    ]);

  return {
    totalUsers: userCounts.totalUsers,
    totalDonors: userCounts.totalDonors,
    recentUsers,
    totalFunding: funding.totalFunding,
    fundingCurrency: funding.fundingCurrency,
    totalDonationRequests,
  };
};
