
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Please login first.",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    if (!decoded.id || !mongoose.isValidObjectId(decoded.id)) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    const user = await User.findById(decoded.id).select("-password");

    if (!user || !user.isActive || user.isDeleted === true) {
      return res.status(401).json({
        success: false,
        message: "User not found, inactive, or deleted.",
      });
    }

    if (!user.restaurantId) {
      return res.status(403).json({
        success: false,
        message: "This account is not associated with a restaurant.",
      });
    }

    req.user = user;
    req.restaurantId = user.restaurantId;

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
};
