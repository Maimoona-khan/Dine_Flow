
import express from "express";

import {
  getSetupStatus,
  loginAdmin,
  registerAdmin,
    updateAdminStatus,
} from "../controllers/authController.js";
import {
  getDashboardStats,
} from "../controllers/dashboardController.js";
import {
  createAdmin,
  getAllAdmins,
  deleteAdmin,
  getDeletedAdmins,
  restoreAdmin,
} from "../scripts/createAdmin.js";

import { protect } from "../middleware/authMiddleware.js";
import {
  authorizeAction,
  authorizePage,
  authorizeRoles,
} from "../middleware/roleMiddleware.js";

const router = express.Router();

// Check if initial admin setup is available
router.get("/setup-status", getSetupStatus);

// Register the first admin only
router.post("/register", registerAdmin);

// Admin login
router.post("/login", loginAdmin);

// Only an authenticated Admin can create another Admin
router.post(
  "/create",
  protect,
  authorizeRoles("admin"),
  createAdmin
);

router.get(
  "/all",
  protect,
  authorizeRoles("admin"),
  getAllAdmins
);

// Get deleted admins
router.get(
  "/deleted",
  protect,
  authorizeRoles("admin"),
  getDeletedAdmins
);

router.get(
  "/dashboard",
  protect,
  authorizeRoles("admin", "manager"),
  authorizePage("dashboard"),
  authorizeAction(["dashboard", "view"]),
  getDashboardStats
);

// Restore deleted admin
router.patch(
  "/restore/:id",
  protect,
  authorizeRoles("admin"),
  restoreAdmin
);
// Soft delete an Admin
router.delete(
  "/:id",
  protect,
  authorizeRoles("admin"),
  deleteAdmin
);
router.patch(
  "/:id/status",
  protect,
  authorizeRoles("admin"),
  updateAdminStatus
);

export default router;
