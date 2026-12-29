
import mongoose from "mongoose";
import Bill from "../models/Bill.js";
import Order from "../models/Order.js";
import Menu from "../models/Menu.js";
import CashSetup from "../models/CashSetup.js";
import CashTransaction from "../models/CashTransaction.js";
import { emitKitchenOrderUpdate } from "../utils/socketEvents.js";

// Helper: check whether the logged-in user is an admin or manager
const isAdminOrManager = (req) =>
  ["admin", "manager"].includes(req.user?.role);

const canManageOrderActions = (req) =>
  isAdminOrManager(req) || Boolean(req.user?.accessRole);

// Helper: build a query for the logged-in user's orders
const getUserOrderFilter = (req) => {
  if (req.user.role === "staff") {
    return { waiter: req.user._id, restaurantId: req.restaurantId };
  }

  if (req.user.role === "customer") {
    return { customer: req.user._id, restaurantId: req.restaurantId };
  }

  return null;
};

const getOrderMutationFilter = (req, id) => ({
  _id: id,
  restaurantId: req.restaurantId,
  ...(getUserOrderFilter(req) || {}),
});

const createOrderError = (message) =>
  Object.assign(new Error(message), { statusCode: 400 });

export const buildOrderItems = async (items, restaurantId, orderType) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw createOrderError("Customer details and order items are required.");
  }

  const menuItemIds = [
    ...new Set(
      items
        .filter(
          (item) => item?.menuItem && mongoose.isValidObjectId(item.menuItem),
        )
        .map((item) => String(item.menuItem)),
    ),
  ];
  const menuItems = await Menu.find({
    _id: { $in: menuItemIds },
    restaurantId,
  });
  const menuItemsById = new Map(
    menuItems.map((menuItem) => [String(menuItem._id), menuItem]),
  );

  let totalAmount = 0;
  const orderItems = [];

  for (const item of items) {
    if (!item?.menuItem || !mongoose.isValidObjectId(item.menuItem)) {
      throw createOrderError("Invalid menu item.");
    }

    const menuItem = menuItemsById.get(String(item.menuItem));
    if (!menuItem || menuItem.isAvailable === false || menuItem.isDeleted) {
      throw createOrderError("One or more menu items are unavailable.");
    }

    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw createOrderError(`Invalid quantity for ${menuItem.name}.`);
    }

    let basePrice = Number(
      orderType === "takeaway"
        ? menuItem.outsidePrice ?? menuItem.price
        : menuItem.price,
    );
    if (menuItem.sizesEnabled) {
      const selectedSize = menuItem.sizes.find(
        (size) => size.name === item.size,
      );
      if (!selectedSize) {
        throw createOrderError(
          `Please select a valid size for ${menuItem.name}.`,
        );
      }
      basePrice = Number(
        orderType === "takeaway"
          ? selectedSize.outsidePrice ?? selectedSize.price
          : selectedSize.price,
      );
    }

    if (item.addons && !Array.isArray(item.addons)) {
      throw createOrderError(`Invalid add-ons for ${menuItem.name}.`);
    }

    const selectedAddons = [];
    for (const requestedAddon of item.addons || []) {
      const addon = menuItem.addons.find(
        (option) => option.name === requestedAddon.name,
      );
      if (!addon) {
        throw createOrderError(`Invalid add-on for ${menuItem.name}.`);
      }
      selectedAddons.push({ name: addon.name, price: Number(addon.price) });
    }

    const addonTotal = selectedAddons.reduce(
      (sum, addon) => sum + addon.price,
      0,
    );
    const unitPrice = basePrice + addonTotal;
    const subtotal = unitPrice * quantity;
    totalAmount += subtotal;
    orderItems.push({
      menuItem: menuItem._id,
      name: menuItem.name,
      quantity,
      size: item.size || "",
      addons: selectedAddons,
      price: unitPrice,
      subtotal,
    });
  }

  return { orderItems, totalAmount };
};

// ==========================================
// CREATE NEW ORDER
// POST /api/orders
// ==========================================

export const createOrder = async (req, res) => {
  try {
    const {
      customerName,
      customerPhone,
      items,
      orderType,
      tableNumber,
      deliveryAddress,
      paymentMethod,
      notes,
    } = req.body;
    const selectedPaymentMethod = paymentMethod || "cash";
    const selectedOrderType = orderType || "dine-in";

    if (!["dine-in", "takeaway", "delivery"].includes(selectedOrderType)) {
      return res.status(400).json({
        success: false,
        message: "Order type must be dine-in, takeaway, or delivery.",
      });
    }

    if (!["cash", "card", "online"].includes(selectedPaymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Payment method must be cash, card, or online.",
      });
    }

    if (!customerName?.trim() || !customerPhone?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Customer details and order items are required.",
      });
    }

    const { orderItems, totalAmount } = await buildOrderItems(
      items,
      req.restaurantId,
      selectedOrderType,
    );

    const cashCollectedAtOrder =
      selectedPaymentMethod === "cash" && totalAmount > 0;
    if (
      cashCollectedAtOrder &&
      !(await CashSetup.exists({ restaurantId: req.restaurantId }))
    ) {
      return res.status(409).json({
        success: false,
        message:
          "Record the opening cash balance before placing a cash-paid order.",
      });
    }

    // Assign customer and waiter correctly
    const orderData = {
      restaurantId: req.restaurantId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      items: orderItems,
      totalAmount,
      orderType: selectedOrderType,
      tableNumber,
      deliveryAddress,
      paymentMethod: selectedPaymentMethod,
      paymentStatus: cashCollectedAtOrder ? "partially_paid" : "pending",
      cashCollectedAtOrder,
      cashCollectedAmount: cashCollectedAtOrder ? totalAmount : 0,
      notes,

      // Only actual customers are assigned as customers.
      ...(req.user.role === "customer" && {
        customer: req.user._id,
      }),

      // Only staff members are assigned as waiters.
      ...(req.user.role === "staff" && {
        waiter: req.user._id,
      }),
    };

    const order = await mongoose.connection.transaction(async (session) => {
      const [order] = await Order.create([orderData], { session });

      if (cashCollectedAtOrder) {
        await CashTransaction.create(
          [
            {
              restaurantId: req.restaurantId,
              type: "in",
              amount: totalAmount,
              category: "Cash sale",
              description: `Order ${order.orderNumber}`,
              referenceType: "order_payment",
              referenceId: order._id,
              sourceKey: `order-payment:${order._id}`,
              createdBy: req.user._id,
              date: order.createdAt,
            },
          ],
          { session }
        );
      }

      return order;
    });
    emitKitchenOrderUpdate(req, order);

    res.status(201).json({
      success: true,
      message: "Order created successfully.",
      order,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// GET ALL ORDERS
// GET /api/orders
// ==========================================

export const getAllOrders = async (req, res) => {
  try {
    let filter = { restaurantId: req.restaurantId };

    if (req.user.role === "staff") {
      filter.waiter = req.user._id;
    } else if (!isAdminOrManager(req)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view these orders.",
      });
    }

    const orders = await Order.find(filter)
      .populate("customer", "name email")
      .populate("waiter", "name email")
      .populate("items.menuItem", "name image")
      .sort({ createdAt: -1 })
      .lean();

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

// ==========================================
// GET SINGLE ORDER
// GET /api/orders/:id
// ==========================================

export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    let filter = { _id: id, restaurantId: req.restaurantId };

    if (!isAdminOrManager(req)) {
      const userFilter = getUserOrderFilter(req);

      if (!userFilter) {
        return res.status(403).json({
          success: false,
          message: "You are not authorized to view this order.",
        });
      }

      filter = { ...filter, ...userFilter };
    }

    const order = await Order.findOne(filter)
      .populate("customer", "name email")
      .populate("waiter", "name email")
      .populate("items.menuItem", "name image");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found or access denied.",
      });
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const editOrder = async (req, res) => {
  try {
    if (!canManageOrderActions(req)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to edit orders.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findOne({
      ...getOrderMutationFilter(req, req.params.id),
    });
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (
      !["pending", "confirmed"].includes(order.orderStatus) ||
      !["pending", "failed"].includes(order.paymentStatus) ||
      order.cashCollectedAtOrder ||
      order.cashCollectedAmount > 0
    ) {
      return res.status(409).json({
        success: false,
        message: "Only unpaid orders that have not entered preparation can be edited.",
      });
    }

    if (await Bill.exists({ order: order._id, restaurantId: req.restaurantId })) {
      return res.status(409).json({
        success: false,
        message: "An order with a generated bill cannot be edited.",
      });
    }

    const {
      customerName,
      customerPhone,
      items,
      orderType,
      tableNumber,
      deliveryAddress,
      paymentMethod,
      notes,
    } = req.body;

    if (!customerName?.trim() || !customerPhone?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Customer details are required.",
      });
    }

    const selectedPaymentMethod = paymentMethod || order.paymentMethod;
    if (!["cash", "card", "online"].includes(selectedPaymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Payment method must be cash, card, or online.",
      });
    }

    const selectedOrderType = orderType || order.orderType;
    if (!["dine-in", "takeaway", "delivery"].includes(selectedOrderType)) {
      return res.status(400).json({
        success: false,
        message: "Order type must be dine-in, takeaway, or delivery.",
      });
    }

    const { orderItems, totalAmount } = await buildOrderItems(
      items,
      req.restaurantId,
      selectedOrderType,
    );

    order.customerName = customerName.trim();
    order.customerPhone = customerPhone.trim();
    order.items = orderItems;
    order.totalAmount = totalAmount;
    order.orderType = selectedOrderType;
    order.tableNumber = selectedOrderType === "dine-in" ? tableNumber?.trim() || "" : "";
    order.deliveryAddress =
      selectedOrderType === "delivery" ? deliveryAddress?.trim() || "" : "";
    order.paymentMethod = selectedPaymentMethod;
    order.notes = notes?.trim() || "";

    await order.save();
    emitKitchenOrderUpdate(req, order);

    return res.status(200).json({
      success: true,
      message: "Order updated successfully.",
      order,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// CANCEL ORDER
// PATCH /api/orders/:id/status
// ADMIN AND MANAGER ONLY
// ==========================================

export const updateOrderStatus = async (req, res) => {
  try {
    if (!canManageOrderActions(req)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to cancel orders.",
      });
    }

    const { orderStatus } = req.body;

    // Kitchen will manage preparation statuses.
    if (orderStatus !== "cancelled") {
      return res.status(403).json({
        success: false,
        message:
          "Only order cancellation is currently allowed. Kitchen manages preparation statuses.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findOne({
      ...getOrderMutationFilter(req, req.params.id),
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (order.orderStatus === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "This order is already cancelled.",
      });
    }

    order.orderStatus = "cancelled";

    await order.save();
    emitKitchenOrderUpdate(req, order);

    res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// UPDATE PAYMENT STATUS
// PATCH /api/orders/:id/payment
// ADMIN AND MANAGER ONLY
// ==========================================

export const updatePaymentStatus = async (req, res) => {
  try {
    if (!canManageOrderActions(req)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update payment status.",
      });
    }

    const { paymentStatus } = req.body;

    const allowedStatuses = ["pending", "failed"];

    if (!allowedStatuses.includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message:
          "Paid and refunded statuses must be recorded through billing payment and refund actions.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findOne({
      ...getOrderMutationFilter(req, req.params.id),
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    if (
      ["partially_paid", "paid", "partially_refunded", "refunded"].includes(
        order.paymentStatus
      )
    ) {
      return res.status(409).json({
        success: false,
        message: "Billing has already recorded a payment for this order.",
      });
    }

    order.paymentStatus = paymentStatus;

    await order.save();

    res.status(200).json({
      success: true,
      message: "Payment status updated successfully.",
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// DELETE ORDER
// DELETE /api/orders/:id
// ADMIN AND MANAGER ONLY
// ==========================================

export const deleteOrder = async (req, res) => {
  try {
    if (!canManageOrderActions(req)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete orders.",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findOne({
      ...getOrderMutationFilter(req, req.params.id),
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    await order.deleteOne();
    emitKitchenOrderUpdate(req, {
      _id: order._id,
      orderStatus: "deleted",
    });

    res.status(200).json({
      success: true,
      message: "Order deleted successfully.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ==========================================
// WAITER DASHBOARD STATISTICS
// GET /api/orders/waiter/dashboard
// STAFF ONLY
// ==========================================

export const getWaiterDashboard = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    // Only orders assigned to this waiter
    const waiterFilter = {
      waiter: req.user._id,
      restaurantId: req.restaurantId,
    };

    const [
      todayOrders,
      activeOrders,
      completedOrders,
      pendingPayments,
      recentOrders,
    ] = await Promise.all([
      Order.countDocuments({
        ...waiterFilter,
        createdAt: { $gte: startOfDay, $lte: endOfDay },
      }),

      Order.countDocuments({
        ...waiterFilter,
        orderStatus: {
          $in: ["pending", "confirmed", "preparing", "ready"],
        },
      }),

      Order.countDocuments({
        ...waiterFilter,
        orderStatus: "completed",
      }),

      Order.countDocuments({
        ...waiterFilter,
        paymentStatus: { $in: ["pending", "partially_paid"] },
      }),

      Order.find(waiterFilter)
        .populate("customer", "name email")
        .populate("waiter", "name email")
        .populate("items.menuItem", "name image")
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        todayOrders,
        activeOrders,
        completedOrders,
        pendingPayments,
      },
      recentOrders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
