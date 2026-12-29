
import express from "express";

import {
  createCategory,
  getCategories,
  getAllCategories,
  updateCategory,
  updateCategoryStatus,
  deleteCategory,
  getDeletedCategories,
  restoreCategory,
} from "../controllers/categoryController.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorizeAction, authorizePage } from "../middleware/roleMiddleware.js";

const router = express.Router();

// View active and inactive categories in Category Management
router.get(
  "/all",
  protect,
  authorizePage("categories"),
  authorizeAction(["categories", "view"]),
  getAllCategories
);

// View active categories
router.get(
  "/",
  protect,
  authorizePage("categories", "menu", "orders"),
  authorizeAction(
    ["categories", "view"],
    ["menu", "view"],
    ["orders", "view"]
  ),
  getCategories
);

// View deleted categories
router.get(
  "/deleted",
  protect,
  authorizePage("categories"),
  authorizeAction(["categories", "view"]),
  getDeletedCategories
);

// Create category
router.post(
  "/",
  protect,
  authorizePage("categories"),
  authorizeAction(["categories", "add"]),
  createCategory
);

// Update category
router.put(
  "/:id",
  protect,
  authorizePage("categories"),
  authorizeAction(["categories", "edit"]),
  updateCategory
);

// Activate / Deactivate category
router.patch(
  "/:id/status",
  protect,
  authorizePage("categories"),
  authorizeAction(["categories", "status"]),
  updateCategoryStatus
);

// Delete category
router.delete(
  "/:id",
  protect,
  authorizePage("categories"),
  authorizeAction(["categories", "delete"]),
  deleteCategory
);

// Restore deleted category
router.patch(
  "/restore/:id",
  protect,
  authorizePage("categories"),
  authorizeAction(["categories", "restore"]),
  restoreCategory
);

export default router;
