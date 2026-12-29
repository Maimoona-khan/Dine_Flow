
import mongoose from "mongoose";
import { randomUUID } from "crypto";

const orderSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },
    orderNumber: {
      type: String,
      unique: true,
      required: true,
    },

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    orderSource: {
      type: String,
      enum: ["waiter", "website"],
      default: "waiter",
    },

    idempotencyKey: {
      type: String,
      default: null,
    },

    trackingTokenHash: {
      type: String,
      default: null,
      select: false,
    },

    customerName: {
      type: String,
      required: true,
      trim: true,
    },

    customerPhone: {
      type: String,
      required: true,
      trim: true,
    },

    waiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    items: [
      {
        menuItem: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Menu",
          required: true,
        },

        name: {
          type: String,
          required: true,
          trim: true,
        },

        quantity: {
          type: Number,
          required: true,
          min: 1,
        },

        size: {
          type: String,
          default: "",
        },

        addons: [
          {
            name: {
              type: String,
              trim: true,
            },
            price: {
              type: Number,
              default: 0,
              min: 0,
            },
          },
        ],

        price: {
          type: Number,
          required: true,
          min: 0,
        },

        subtotal: {
          type: Number,
          required: true,
          min: 0,
        },
      },
    ],

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    orderType: {
      type: String,
      enum: ["dine-in", "takeaway", "delivery"],
      default: "dine-in",
    },

    tableNumber: {
      type: String,
      default: "",
    },

    deliveryAddress: {
      type: String,
      default: "",
    },

    paymentMethod: {
      type: String,
      enum: ["cash", "card", "online"],
      default: "cash",
    },

    paymentStatus: {
      type: String,
      enum: [
        "pending",
        "partially_paid",
        "paid",
        "failed",
        "partially_refunded",
        "refunded",
      ],
      default: "pending",
    },

    cashCollectedAtOrder: {
      type: Boolean,
      default: false,
    },

    cashCollectedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    orderStatus: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "preparing",
        "ready",
        "completed",
        "cancelled",
      ],
      default: "pending",
    },

    notes: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Generate a unique order number
orderSchema.pre("validate", function () {
  if (!this.orderNumber) {
    this.orderNumber = `ORD-${Date.now()}-${randomUUID()}`;
  }
});

// Indexes for frequently queried orders
orderSchema.index({ restaurantId: 1 });
orderSchema.index({ restaurantId: 1, createdAt: -1 });
orderSchema.index({ waiter: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index(
  { restaurantId: 1, idempotencyKey: 1 },
  { unique: true, sparse: true },
);

const Order = mongoose.model("Order", orderSchema);

export default Order;
