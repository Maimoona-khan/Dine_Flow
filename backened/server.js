import jwt from "jsonwebtoken";
import { createHash } from "crypto";
import User from "./models/User.js";
import Order from "./models/Order.js";
import Restaurant from "./models/Restaurant.js";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";

import connectDB from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import menuRoutes from "./routes/menuRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import kitchenRoutes from "./routes/kitchenRoutes.js";
import billRoutes from "./routes/billRoutes.js";
import floorRoutes from "./routes/floorRoutes.js";
import tableRoutes from "./routes/tableRoutes.js";
import cashRoutes from "./routes/cashRoutes.js";
import accessRoleRoutes from "./routes/accessRoleRoutes.js";
import publicRoutes from "./routes/publicRoutes.js";
import migrateLegacyTenantData from "./utils/migrateLegacyTenantData.js";

dotenv.config();

const app = express();

const PORT = process.env.PORT || 3000;
const FRONTEND_URL =
  process.env.FRONTEND_URL || "http://localhost:5173";
const allowedFrontendOrigins = [
  FRONTEND_URL,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedFrontendOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin not allowed by CORS"));
    },
    allowedHeaders: ["Content-Type", "Authorization", "X-Restaurant-Slug"],
  })
);

app.use(express.json());

// ==========================================
// API ROUTES
// ==========================================

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/users", userRoutes);
app.use("/api/access-roles", accessRoleRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/kitchen", kitchenRoutes);
app.use("/api/bills", billRoutes);
app.use("/api/floors", floorRoutes);
app.use("/api/tables", tableRoutes);
app.use("/api/cash", cashRoutes);
app.use("/api/public", publicRoutes);

// ==========================================
// HTTP SERVER
// ==========================================

const server = http.createServer(app);

// ==========================================
// SOCKET.IO CONFIGURATION
// ==========================================

const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin || allowedFrontendOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin not allowed by CORS"));
    },
    methods: ["GET", "POST"],
  },
});

// Make io accessible inside controllers
app.set("io", io);

// ==========================================
// SOCKET CONNECTION
// ==========================================

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const user = await User.findById(decoded.id)
        .select("-password")
        .populate("accessRole", "pages");

      if (!user || !user.isActive || user.isDeleted === true) {
        return next(new Error("User not authorized"));
      }

      socket.user = user;
      return next();
    }

    const { orderNumber, trackingToken, phone, restaurantSlug } =
      socket.handshake.auth || {};
    if (!orderNumber || (!trackingToken && !phone) || !restaurantSlug) {
      return next(new Error("Authentication required"));
    }

    const restaurant = await Restaurant.findOne({
      slug: restaurantSlug,
      isActive: true,
    }).select("_id");
    if (!restaurant) {
      return next(new Error("Restaurant not found"));
    }

    const order = await Order.findOne({
      restaurantId: restaurant._id,
      orderNumber,
    });
    if (!order) {
      return next(new Error("Order not found"));
    }

    const phoneMatches =
      phone &&
      order.customerPhone.trim().toLowerCase() === phone.trim().toLowerCase();
    const tokenMatches =
      trackingToken &&
      order.trackingTokenHash ===
        createHash("sha256").update(trackingToken).digest("hex");

    if (!phoneMatches && !tokenMatches) {
      return next(new Error("Order not authorized"));
    }

    socket.trackedOrderId = String(order._id);
    socket.join(`order:${order._id}`);

    next();
  } catch (error) {
    next(new Error("Invalid or expired token"));
  }
});

io.on("connection", (socket) => {
  const defaultKitchenRoles = ["manager", "staff", "kitchen_head"];
  const hasKitchenAccess =
    socket.user &&
    (socket.user.role === "admin" ||
      (socket.user.accessRole
        ? socket.user.accessRole.pages.includes("kitchen")
        : defaultKitchenRoles.includes(socket.user.role)));

  if (hasKitchenAccess && socket.user.restaurantId) {
    socket.join(`kitchen:${socket.user.restaurantId}`);
  }

  console.log("Socket connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});

// ==========================================
// START SERVER
// ==========================================

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    await connectDB();
    await migrateLegacyTenantData();

    server.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
      console.log("Socket.IO is ready");
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exitCode = 1;
  }
};

startServer();
