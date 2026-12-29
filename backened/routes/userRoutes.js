import express from "express";

import {
  registerUser,
  getAllUsers,
  getUserById,
  updateUser,
  updateUserStatus,
  deleteUser,
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";
import {
  authorizeAction,
  authorizePage,
  authorizeRoles,
} from "../middleware/roleMiddleware.js";
const router = express.Router();

router.post(
  "/register",
  protect,
  authorizeRoles("admin"),
  authorizePage("staff"),
  authorizeAction(["staff", "add"]),
  registerUser
);

router.get(
  "/",
  protect,
  authorizeRoles("admin"),
  authorizePage("staff"),
  authorizeAction(["staff", "view"]),
  getAllUsers
);

router.get(
  "/:id",
  protect,
  authorizeRoles("admin"),
  authorizePage("staff"),
  authorizeAction(["staff", "view"]),
  getUserById
);

router.put(
  "/:id",
  protect,
  authorizeRoles("admin"),
  authorizePage("staff"),
  authorizeAction(["staff", "edit"]),
  updateUser
);

router.patch(
  "/:id/status",
  protect,
  authorizeRoles("admin"),
  authorizePage("staff"),
  authorizeAction(["staff", "status"]),
  updateUserStatus
);

router.delete(
  "/:id",
  protect,
  authorizeRoles("admin"),
  authorizePage("staff"),
  authorizeAction(["staff", "delete"]),
  deleteUser
);

export default router;
