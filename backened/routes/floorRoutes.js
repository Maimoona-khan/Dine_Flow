
import express from "express";

import {
  createFloor,
  getAllFloors,
  getFloorById,
  updateFloor,
  updateFloorStatus,
  deleteFloor,
} from "../controllers/floorController.js";

import { protect } from "../middleware/authMiddleware.js";
import { authorizeAction, authorizePage } from "../middleware/roleMiddleware.js";

const router = express.Router();

// All floor routes require login
router.use(protect);

// Create Floor
router.post(
  "/",
  authorizePage("floors"),
  authorizeAction(["floors", "add"]),
  createFloor
);

// Get All Floors
router.get(
  "/",
  authorizePage("floors", "orders"),
  authorizeAction(["floors", "view"], ["orders", "view"]),
  getAllFloors
);

// Get Single Floor
router.get(
  "/:id",
  authorizePage("floors", "orders"),
  authorizeAction(["floors", "view"], ["orders", "view"]),
  getFloorById
);

// Update Floor
router.put(
  "/:id",
  authorizePage("floors"),
  authorizeAction(["floors", "edit"]),
  updateFloor
);

// Activate / Deactivate Floor
router.patch(
  "/:id/status",
  authorizePage("floors"),
  authorizeAction(["floors", "status"]),
  updateFloorStatus
);

// Delete Floor
router.delete(
  "/:id",
  authorizePage("floors"),
  authorizeAction(["floors", "delete"]),
  deleteFloor
);

export default router;
