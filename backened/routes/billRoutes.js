
import express from "express";

import {
  generateBill,
  getAllBills,
  getBillById,
  getBillByOrderId,
} from "../controllers/billController.js";

import {
  recordPayment,
  recordRefund,
  getPaymentHistory,
} from "../controllers/paymentController.js";
import { protect } from "../middleware/authMiddleware.js";

import {
  authorizeAction,
  authorizePage,
  authorizeRoles
} from "../middleware/roleMiddleware.js";

import { getBillingDashboard } from "../controllers/billingDashboardController.js";
const router = express.Router();

// Billing Dashboard Statistics
router.get(
  "/dashboard",
  protect,
  authorizeRoles("admin", "manager"),
  authorizePage("billing"),
  authorizeAction(["billing", "view"]),
  getBillingDashboard
);

// ==========================================
// BILL ROUTES
// ==========================================

// Generate bill
router.post(
  "/generate",
  protect,
  authorizeRoles("admin", "manager"),
  authorizePage("billing"),
  authorizeAction(["billing", "add"]),
  generateBill
);

// Get all bills
router.get(
  "/",
  protect,
  authorizeRoles("admin", "manager"),
  authorizePage("billing"),
  authorizeAction(["billing", "view"]),
  getAllBills
);

// Get bill by order ID
router.get(
  "/order/:orderId",
  protect,
  authorizeRoles("admin", "manager"),
  authorizePage("billing"),
  authorizeAction(["billing", "view"]),
  getBillByOrderId
);

// ==========================================
// PAYMENT ROUTES
// ==========================================

// Record payment
router.post(
  "/:billId/payment",
  protect,
  authorizeRoles("admin", "manager"),
  authorizePage("billing"),
  authorizeAction(["billing", "payment"]),
  recordPayment
);

router.post(
  "/:billId/refund",
  protect,
  authorizeRoles("admin", "manager"),
  authorizePage("billing"),
  authorizeAction(["billing", "refund"]),
  recordRefund
);

// Get payment history
router.get(
  "/:billId/payments",
  protect,
  authorizeRoles("admin", "manager"),
  authorizePage("billing"),
  authorizeAction(["billing", "view"]),
  getPaymentHistory
);

// ==========================================
// SINGLE BILL ROUTE
// Keep this route last
// ==========================================

router.get(
  "/:id",
  protect,
  authorizeRoles("admin", "manager"),
  authorizePage("billing"),
  authorizeAction(["billing", "view"]),
  getBillById
);

export default router;
