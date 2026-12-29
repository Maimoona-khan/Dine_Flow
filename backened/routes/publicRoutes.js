import express from "express";
import {
  getPublicCategories,
  getPublicMenu,
  getPublicRestaurant,
  createPublicOrder,
  trackPublicOrder,
} from "../controllers/publicController.js";
import resolvePublicRestaurant from "../middleware/publicRestaurantMiddleware.js";

const router = express.Router();

router.use(resolvePublicRestaurant);

router.get("/restaurant", getPublicRestaurant);
router.get("/categories", getPublicCategories);
router.get("/menu", getPublicMenu);
router.post("/orders", createPublicOrder);
router.post("/orders/track", trackPublicOrder);

export default router;
