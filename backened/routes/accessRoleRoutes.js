import express from "express";
import {
  createAccessRole,
  deleteAccessRole,
  getAccessRoles,
  updateAccessRole,
} from "../controllers/accessRoleController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect, authorizeRoles("admin"));
router.get("/", getAccessRoles);
router.post("/", createAccessRole);
router.put("/:id", updateAccessRole);
router.delete("/:id", deleteAccessRole);

export default router;
