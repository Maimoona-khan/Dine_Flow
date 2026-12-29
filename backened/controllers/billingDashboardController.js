
import Bill from "../models/Bill.js";

export const getBillingDashboard = async (req, res) => {
  try {
    const [
      totalBills,
      paidBills,
      pendingBills,
      partiallyPaidBills,
      partiallyRefundedBills,
      refundedBills,
      revenueResult,
      outstandingResult,
    ] = await Promise.all([
      Bill.countDocuments({ restaurantId: req.restaurantId }),

      Bill.countDocuments({
        restaurantId: req.restaurantId,
        paymentStatus: "paid",
      }),

      Bill.countDocuments({
        restaurantId: req.restaurantId,
        paymentStatus: "pending",
      }),

      Bill.countDocuments({
        restaurantId: req.restaurantId,
        paymentStatus: "partially_paid",
      }),

      Bill.countDocuments({
        restaurantId: req.restaurantId,
        paymentStatus: "partially_refunded",
      }),

      Bill.countDocuments({
        restaurantId: req.restaurantId,
        paymentStatus: "refunded",
      }),

      Bill.aggregate([
        {
          $match: {
            restaurantId: req.restaurantId,
            paymentStatus: {
              $in: ["paid", "partially_refunded", "refunded"],
            },
          },
        },
        {
          $group: {
            _id: null,
            total: {
              $sum: {
                $subtract: [
                  "$amountPaid",
                  { $ifNull: ["$amountRefunded", 0] },
                ],
              },
            },
          },
        },
      ]),

      Bill.aggregate([
        {
          $match: {
            restaurantId: req.restaurantId,
            paymentStatus: { $in: ["pending", "partially_paid"] },
          },
        },
        {
          $group: {
            _id: null,
            total: { $sum: "$balanceDue" },
          },
        },
      ]),
    ]);

    return res.status(200).json({
      success: true,
      dashboard: {
        totalBills,
        paidBills,
        pendingBills,
        partiallyPaidBills,
        partiallyRefundedBills,
        refundedBills,
        totalRevenue: revenueResult[0]?.total || 0,
        outstandingBalance: outstandingResult[0]?.total || 0,
      },
    });
  } catch (error) {
    console.error("Billing Dashboard Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch billing dashboard.",
      error: error.message,
    });
  }
};
