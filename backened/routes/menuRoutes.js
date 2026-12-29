
import express from "express";

import {
  createMenuItem,
  getMenuItems,
  updateMenuItem,
  deleteMenuItem,
  getDeletedMenuItems,
  restoreMenuItem,
  updateMenuAvailability,
} from "../controllers/menuController.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorizeAction, authorizePage } from "../middleware/roleMiddleware.js";

const router = express.Router();

// View menu
router.get(
  "/",
  protect,
  authorizePage("menu", "orders"),
  authorizeAction(["menu", "view"], ["orders", "view"]),
  getMenuItems
);

// View deleted menu items
router.get(
  "/deleted",
  protect,
  authorizePage("menu"),
  authorizeAction(["menu", "view"]),
  getDeletedMenuItems
);

// Add menu item
router.post(
  "/",
  protect,
  authorizePage("menu"),
  authorizeAction(["menu", "add"]),
  createMenuItem
);

// Update menu item
router.put(
  "/:id",
  protect,
  authorizePage("menu"),
  authorizeAction(["menu", "edit"]),
  updateMenuItem
);

// Change menu item availability
router.patch(
  "/:id/availability",
  protect,
  authorizePage("menu"),
  authorizeAction(["menu", "availability"]),
  updateMenuAvailability
);

// Delete menu item
router.delete(
  "/:id",
  protect,
  authorizePage("menu"),
  authorizeAction(["menu", "delete"]),
  deleteMenuItem
);

// Restore deleted menu item
router.patch(
  "/restore/:id",
  protect,
  authorizePage("menu"),
  authorizeAction(["menu", "restore"]),
  restoreMenuItem
);

export default router;
