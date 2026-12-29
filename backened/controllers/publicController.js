import Category from "../models/Category.js";
import Menu from "../models/Menu.js";
import Order from "../models/Order.js";
import { createHash, randomBytes } from "crypto";
import { buildOrderItems } from "./orderController.js";
import { emitKitchenOrderUpdate } from "../utils/socketEvents.js";

export const getPublicRestaurant = async (req, res) => {
  res.status(200).json({
    success: true,
    restaurant: req.publicRestaurant,
  });
};

export const getPublicCategories = async (req, res) => {
  const categories = await Category.find({
    restaurantId: req.restaurantId,
    isDeleted: { $ne: true },
    isActive: true,
  })
    .select("name description")
    .sort({ name: 1 })
    .lean();

  res.status(200).json({
    success: true,
    count: categories.length,
    categories,
  });
};

export const getPublicMenu = async (req, res) => {
  const menuItems = await Menu.find({
    restaurantId: req.restaurantId,
    isDeleted: { $ne: true },
    isAvailable: { $ne: false },
  })
    .populate("category", "name")
    .select(
      "name description price outsidePrice sizesEnabled sizes addons category image isAvailable"
    )
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    count: menuItems.length,
    menuItems,
  });
};

export const createPublicOrder = async (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      items,
      orderType,
      deliveryAddress,
      notes,
      idempotencyKey,
    } = req.body;

    if (!idempotencyKey?.trim()) {
      return res.status(400).json({
        success: false,
        message: "A unique submission key is required.",
      });
    }

    if (!customerName?.trim() || !customerPhone?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Customer name and phone number are required.",
      });
    }

    if (!["takeaway", "delivery"].includes(orderType)) {
      return res.status(400).json({
        success: false,
        message: "Public website orders must be takeaway or delivery.",
      });
    }

    if (orderType === "delivery" && !deliveryAddress?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Delivery address is required.",
      });
    }

    const normalizedKey = idempotencyKey.trim();
    const existingOrder = await Order.findOne({
      restaurantId: req.restaurantId,
      idempotencyKey: normalizedKey,
    });

    if (existingOrder) {
      return res.status(200).json({
        success: true,
        repeated: true,
        message: "This order has already been submitted.",
        order: existingOrder,
      });
    }

    const { orderItems, totalAmount } = await buildOrderItems(
      items,
      req.restaurantId,
      orderType,
    );

    const trackingToken = randomBytes(24).toString("base64url");
    const order = await Order.create({
      restaurantId: req.restaurantId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      items: orderItems,
      totalAmount,
      orderType,
      deliveryAddress:
        orderType === "delivery" ? deliveryAddress.trim() : "",
      paymentMethod: "cash",
      paymentStatus: "pending",
      cashCollectedAtOrder: false,
      cashCollectedAmount: 0,
      orderStatus: "pending",
      orderSource: "website",
      idempotencyKey: normalizedKey,
      trackingTokenHash: createHash("sha256").update(trackingToken).digest("hex"),
      notes: notes?.trim() || "",
    });

    emitKitchenOrderUpdate(req, order);

    res.status(201).json({
      success: true,
      message: "Order created successfully.",
      order,
      trackingToken,
    });
  } catch (error) {
    if (error?.code === 11000) {
      const existingOrder = await Order.findOne({
        restaurantId: req.restaurantId,
        idempotencyKey: req.body.idempotencyKey?.trim(),
      });
      if (existingOrder) {
        return res.status(200).json({
          success: true,
          repeated: true,
          message: "This order has already been submitted.",
          order: existingOrder,
        });
      }
    }
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

const publicOrderTrackingView = (order) => ({
  _id: order._id,
  orderNumber: order.orderNumber,
  customerName: order.customerName,
  orderType: order.orderType,
  orderStatus: order.orderStatus,
  totalAmount: order.totalAmount,
  createdAt: order.createdAt,
  items: order.items.map((item) => ({
    name: item.name,
    quantity: item.quantity,
    size: item.size,
    addons: item.addons,
  })),
});

export const trackPublicOrder = async (req, res) => {
  try {
    const { orderNumber, phone, trackingToken } = req.body;
    if (!orderNumber?.trim() || (!phone?.trim() && !trackingToken?.trim())) {
      return res.status(400).json({
        success: false,
        message: "Order number and phone number or tracking token are required.",
      });
    }

    const order = await Order.findOne({
      restaurantId: req.restaurantId,
      orderNumber: orderNumber.trim(),
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found or access denied.",
      });
    }

    let authorized = false;
    if (phone?.trim()) {
      authorized =
        order.customerPhone.trim().toLowerCase() ===
        phone.trim().toLowerCase();
    }
    if (!authorized && trackingToken?.trim()) {
      const tokenHash = createHash("sha256")
        .update(trackingToken.trim())
        .digest("hex");
      authorized = order.trackingTokenHash === tokenHash;
    }

    if (!authorized) {
      return res.status(403).json({
        success: false,
        message: "Order not found or access denied.",
      });
    }

    res.status(200).json({
      success: true,
      order: publicOrderTrackingView(order),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to retrieve order status.",
    });
  }
};
