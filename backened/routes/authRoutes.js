
import express from "express";

import {
  registerUser,
  loginUser,
  loginAdmin,
  registerCustomer,
  loginCustomer,
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";
import {
  authorizeAction,
  authorizePage,
} from "../middleware/roleMiddleware.js";

const router = express.Router();

// Admin login
router.post("/admin/login", loginAdmin);

// Manager, Staff, and Kitchen Head login
router.post("/login", loginUser);

// Customer Self Registration
router.post("/customer/register", registerCustomer);

// Admins and roles with staff-add permission can register team accounts
router.post(
  "/register",
  protect,
  authorizePage("staff"),
  authorizeAction(["staff", "add"]),
  registerUser
);


// Customer login
router.post("/customer/login", loginCustomer);
export default router;
