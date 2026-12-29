import mongoose from "mongoose";
import Order from "../models/Order.js";
import { emitKitchenOrderUpdate } from "../utils/socketEvents.js";

const activeKitchenStatuses = ["pending", "confirmed", "preparing", "ready"];
const allowedTransitions = {
  pending: ["preparing"],
  confirmed: ["preparing"],
  preparing: ["ready"],
  ready: ["completed"],
};

export const getKitchenOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      restaurantId: req.restaurantId,
      orderStatus: { $in: activeKitchenStatuses },
    })
      .select(
        "orderNumber customerName items orderType tableNumber notes orderStatus createdAt",
      )
      .sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const updateKitchenOrderStatus = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const { orderStatus } = req.body;

    if (!["preparing", "ready", "completed"].includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid kitchen order status.",
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      restaurantId: req.restaurantId,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (!allowedTransitions[order.orderStatus]?.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `Order cannot move from ${order.orderStatus} to ${orderStatus}.`,
      });
    }

    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        restaurantId: req.restaurantId,
        orderStatus: order.orderStatus,
      },
      { $set: { orderStatus } },
      { new: true, runValidators: true },
    );

    if (!updatedOrder) {
      return res.status(409).json({
        success: false,
        message: "This order changed before the update could be applied. Refresh and try again.",
      });
    }

    emitKitchenOrderUpdate(req, updatedOrder);

    res.status(200).json({
      success: true,
      message: "Kitchen order status updated successfully.",
      order: updatedOrder,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};