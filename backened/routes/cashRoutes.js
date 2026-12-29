import express from "express";
import {
  createCashExpense,
  createExpenseHead,
  createCashSetup,
  getCashDashboard,
  getExpenseHeads,
  getExpenseReport,
  getCashSetup,
  getCashTransactions,
} from "../controllers/cashController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  authorizeAction,
  authorizePage,
  authorizeRoles,
} from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect, authorizeRoles("admin", "manager"));

router.get(
  "/setup",
  authorizePage("cash"),
  authorizeAction(["cash", "view"]),
  getCashSetup
);
router.post(
  "/setup",
  authorizeRoles("admin"),
  authorizePage("cash"),
  authorizeAction(["cash", "configure"]),
  createCashSetup
);
router.get(
  "/dashboard",
  authorizePage("cash"),
  authorizeAction(["cash", "view"]),
  getCashDashboard
);
router.get(
  "/transactions",
  authorizePage("cash"),
  authorizeAction(["cash", "view"]),
  getCashTransactions
);
router.get(
  "/expenses/heads",
  authorizePage("expenses"),
  authorizeAction(["expenses", "view"]),
  getExpenseHeads
);
router.post(
  "/expenses/heads",
  authorizePage("expenses"),
  authorizeAction(["expenses", "add"]),
  createExpenseHead
);
router.get(
  "/expenses/report",
  authorizePage("expenses"),
  authorizeAction(["expenses", "view"]),
  getExpenseReport
);
router.post(
  "/expenses",
  authorizePage("expenses"),
  authorizeAction(["expenses", "add"]),
  createCashExpense
);

export default router;
