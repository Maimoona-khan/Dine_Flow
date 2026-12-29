
import User from "../models/User.js";
import Order from "../models/Order.js";
import Bill from "../models/Bill.js";

export const getDashboardStats = async (req, res) => {
  try {
    const restaurantId = req.restaurantId;

    const [
      totalUsers,
      totalAdmins,
      totalOrders,
      revenueResult,
      recentOrders,
      orderStatistics,
    ] = await Promise.all([
      User.countDocuments({
        restaurantId,
        role: {
          $in: ["customer", "manager", "staff", "kitchen_head"],
        },
        isDeleted: { $ne: true },
      }),
      User.countDocuments({
        restaurantId,
        role: "admin",
        isDeleted: { $ne: true },
      }),
      Order.countDocuments({ restaurantId }),
      Bill.aggregate([
        { $match: { restaurantId } },
        {
          $group: {
            _id: null,
            totalCollected: { $sum: "$amountPaid" },
            totalRefunded: { $sum: "$amountRefunded" },
          },
        },
      ]),
      Order.find({ restaurantId })
        .select(
          "orderNumber customerName totalAmount orderStatus orderType createdAt"
        )
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Order.aggregate([
        { $match: { restaurantId } },
        {
          $group: {
            _id: "$orderStatus",
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const totalCollected =
      revenueResult[0]?.totalCollected || 0;

    const totalRefunded =
      revenueResult[0]?.totalRefunded || 0;

    const totalRevenue = Math.max(
      0,
      totalCollected - totalRefunded
    );

    const formattedOrderStatistics = {
      pending: 0,
      confirmed: 0,
      preparing: 0,
      ready: 0,
      completed: 0,
      cancelled: 0,
    };

    orderStatistics.forEach((item) => {
      formattedOrderStatistics[item._id] = item.count;
    });

    return res.status(200).json({
      success: true,
      data: {
        totalUsers,
        totalAdmins,
        totalOrders,
        totalRevenue,
        totalCollected,
        totalRefunded,
        recentOrders,
        orderStatistics: formattedOrderStatistics,
      },
    });
  } catch (error) {
    console.error("Dashboard Stats Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard statistics.",
    });
  }
};
