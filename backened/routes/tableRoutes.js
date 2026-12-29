
import express from "express";

import {
  createTable,
  getAllTables,
  getTablesByFloor,
  getTableById,
  updateTable,
  updateTableStatus,
  deleteTable,
} from "../controllers/tableController.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorizeAction, authorizePage } from "../middleware/roleMiddleware.js";

const router = express.Router();

// All table routes require login
router.use(protect);

// View all tables
router.get(
  "/",
  authorizePage("floors", "orders"),
  authorizeAction(["floors", "view"], ["orders", "view"]),
  getAllTables
);

// View tables by floor
router.get(
  "/floor/:floorId",
  authorizePage("floors", "orders"),
  authorizeAction(["floors", "view"], ["orders", "view"]),
  getTablesByFloor
);

// View single table
router.get(
  "/:id",
  authorizePage("floors", "orders"),
  authorizeAction(["floors", "view"], ["orders", "view"]),
  getTableById
);

// Create table
router.post(
  "/",
  authorizePage("floors"),
  authorizeAction(["floors", "add"]),
  createTable
);

// Update table
router.put(
  "/:id",
  authorizePage("floors"),
  authorizeAction(["floors", "edit"]),
  updateTable
);

// Update table status
router.patch(
  "/:id/status",
  authorizePage("floors"),
  authorizeAction(["floors", "status"]),
  updateTableStatus
);

// Delete table
router.delete(
  "/:id",
  authorizePage("floors"),
  authorizeAction(["floors", "delete"]),
  deleteTable
);

export default router;
