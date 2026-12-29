import express from "express";

import {
  getKitchenOrders,
  updateKitchenOrderStatus,
} from "../controllers/kitchenController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  authorizeAction,
  authorizePage,
  authorizeRoles,
} from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(
  protect,
  authorizeRoles("admin", "manager", "staff", "kitchen_head"),
  authorizePage("kitchen")
);

router.get("/orders", authorizeAction(["kitchen", "view"]), getKitchenOrders);
router.patch(
  "/orders/:id/status",
  authorizeAction(["kitchen", "status"]),
  updateKitchenOrderStatus
);

export default router;
