
import mongoose from "mongoose";
import Bill from "../models/Bill.js";
import Order from "../models/Order.js";

// ==========================================
// 1. GENERATE BILL FROM COMPLETED ORDER
// ==========================================

export const generateBill = async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid order ID.",
      });
    }

    // Find the original order
    const order = await Order.findOne({
      _id: orderId,
      restaurantId: req.restaurantId,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    // Only completed orders can be billed
    if (order.orderStatus !== "completed") {
      return res.status(400).json({
        success: false,
        message: "Only completed orders can be billed.",
      });
    }

    // Prevent duplicate bills
    const existingBill = await Bill.findOne({
      order: orderId,
      restaurantId: req.restaurantId,
    });

    if (existingBill) {
      return res.status(409).json({
        success: false,
        message: "A bill already exists for this order.",
        bill: existingBill,
      });
    }

    if (!order.items || order.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "This order has no items.",
      });
    }

    // Calculate subtotal from order items
    const subtotal = order.items.reduce(
      (total, item) => total + Number(item.subtotal || 0),
      0
    );

    // Get optional discount
    const discountAmount = Number(req.body.discountAmount || 0);

    if (
      !Number.isFinite(discountAmount) ||
      discountAmount < 0 ||
      discountAmount > subtotal + 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid discount amount.",
      });
    }

    // Fixed tax of Rs. 5
    const taxAmount = 5;
    const grandTotal = Math.max(
      0,
      subtotal + taxAmount - discountAmount
    );
    const amountPaid = order.cashCollectedAtOrder
      ? Number(order.cashCollectedAmount || 0)
      : 0;

    // Create bill
    const bill = await Bill.create({
      restaurantId: req.restaurantId,
      order: order._id,
      orderNumber: order.orderNumber,

      customer: order.customer || null,
      customerName: order.customerName,
      customerPhone: order.customerPhone,

      items: order.items.map((item) => ({
        menuItem: item.menuItem,
        name: item.name,
        quantity: item.quantity,
        size: item.size || "",
        addons: item.addons || [],
        price: item.price,
        subtotal: item.subtotal,
      })),

      subtotal,
      taxAmount,
      discountAmount,
      grandTotal,

      amountPaid,
      balanceDue: Math.max(0, grandTotal - amountPaid),

      paymentMethod: order.paymentMethod || "cash",
      paymentHistory:
        amountPaid > 0
          ? [
              {
                amount: amountPaid,
                method: "cash",
                idempotencyKey: `order-payment:${order._id}`,
                createdBy: order.waiter || order.customer || null,
                note: "Cash collected when the order was placed.",
                paidAt: order.createdAt,
              },
            ]
          : [],
      paymentStatus: amountPaid > 0 ? "partially_paid" : "pending",

      notes: req.body.notes || "",
      createdBy: req.user?._id || null,
    });

    return res.status(201).json({
      success: true,
      message: "Bill generated successfully.",
      bill,
    });
  } catch (error) {
    // Handle duplicate order bill (unique index)
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A bill already exists for this order.",
      });
    }

    console.error("Generate Bill Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate bill.",
      error: error.message,
    });
  }
};

// ==========================================
// 2. GET ALL BILLS
// ==========================================

export const getAllBills = async (req, res) => {
  try {
    const { paymentStatus, search } = req.query;

    const filter = { restaurantId: req.restaurantId };

    if (
      paymentStatus &&
      [
        "pending",
        "partially_paid",
        "paid",
        "partially_refunded",
        "refunded",
      ].includes(
        paymentStatus
      )
    ) {
      filter.paymentStatus = paymentStatus;
    }

    if (search) {
      filter.$or = [
        { billNumber: { $regex: search, $options: "i" } },
        { orderNumber: { $regex: search, $options: "i" } },
        { customerName: { $regex: search, $options: "i" } },
        { customerPhone: { $regex: search, $options: "i" } },
      ];
    }

    const bills = await Bill.find(filter)
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bills.length,
      bills,
    });
  } catch (error) {
    console.error("Get All Bills Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch bills.",
      error: error.message,
    });
  }
};

// ==========================================
// 3. GET SINGLE BILL BY ID
// ==========================================

export const getBillById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bill ID.",
      });
    }

    const bill = await Bill.findOne({
      _id: id,
      restaurantId: req.restaurantId,
    })
      .populate("createdBy", "name email")
      .populate("customer", "name email phone");

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: "Bill not found.",
      });
    }

    return res.status(200).json({
      success: true,
      bill,
    });
  } catch (error) {
    console.error("Get Bill By ID Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch bill.",
      error: error.message,
    });
  }
};

// ==========================================
// 4. GET BILL BY ORDER ID
// ==========================================

export const getBillByOrderId = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const bill = await Bill.findOne({
      order: orderId,
      restaurantId: req.restaurantId,
    });

    if (!bill) {
      return res.status(404).json({
        success: false,
        message: "No bill found for this order.",
      });
    }

    return res.status(200).json({
      success: true,
      bill,
    });
  } catch (error) {
    console.error("Get Bill By Order ID Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch bill.",
      error: error.message,
    });
  }
};
