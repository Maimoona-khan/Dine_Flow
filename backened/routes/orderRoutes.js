
import express from "express";

import {
  createOrder,
  editOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  updatePaymentStatus,
  deleteOrder,
  getWaiterDashboard,
} from "../controllers/orderController.js";

import { protect } from "../middleware/authMiddleware.js";
import {
  authorizeAction,
  authorizePage,
  authorizeRoles,
} from "../middleware/roleMiddleware.js";

const router = express.Router();

// ==========================================
// CREATE ORDER
// Admin, Manager, Staff, Customer
// ==========================================
router.post(
  "/",
  protect,
  authorizeRoles("admin", "manager", "staff", "customer"),
  authorizePage("orders"),
  authorizeAction(["orders", "add"]),
  createOrder
);

// ==========================================
// WAITER DASHBOARD
// Staff only
// Keep before /:id
// ==========================================
router.get(
  "/waiter/dashboard",
  protect,
  authorizeRoles("staff"),
  authorizePage("orders"),
  authorizeAction(["orders", "view"]),
  getWaiterDashboard
);

// ==========================================
// GET ALL ORDERS
// Admin, Manager, Staff
// ==========================================
router.get(
  "/",
  protect,
  authorizeRoles("admin", "manager", "staff"),
  authorizePage("orders"),
  authorizeAction(["orders", "view"]),
  getAllOrders
);

// ==========================================
// GET SINGLE ORDER
// Admin, Manager, Staff, Customer
// Controller checks ownership
// ==========================================
router.get(
  "/:id",
  protect,
  authorizeRoles("admin", "manager", "staff", "customer"),
  authorizePage("orders"),
  authorizeAction(["orders", "view"]),
  getOrderById
);

router.patch(
  "/:id",
  protect,
  authorizeRoles("admin", "manager"),
  authorizePage("orders"),
  authorizeAction(["orders", "edit"]),
  editOrder
);

// ==========================================
// CANCEL ORDER
// Admin, Manager
// ==========================================
router.patch(
  "/:id/status",
  protect,
  authorizeRoles("admin", "manager"),
  authorizePage("orders"),
  authorizeAction(["orders", "cancel"]),
  updateOrderStatus
);

// ==========================================
// UPDATE PAYMENT
// Admin, Manager
// ==========================================
router.patch(
  "/:id/payment",
  protect,
  authorizeRoles("admin", "manager"),
  authorizePage("orders"),
  authorizeAction(["orders", "payment"]),
  updatePaymentStatus
);

// ==========================================
// DELETE ORDER
// Admin, Manager
// ==========================================
router.delete(
  "/:id",
  protect,
  authorizeRoles("admin", "manager"),
  authorizePage("orders"),
  authorizeAction(["orders", "delete"]),
  deleteOrder
);

export default router;
