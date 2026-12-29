
import mongoose from "mongoose";

const billSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },
    billNumber: {
      type: String,
      unique: true,
      trim: true,
    },

    // Link bill to its original order
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
    },

    orderNumber: {
      type: String,
      required: true,
    },

    // Customer information
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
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

    // Snapshot of ordered items
    items: [
      {
        menuItem: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Menu",
        },

        name: {
          type: String,
          required: true,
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
            name: String,
            price: {
              type: Number,
              default: 0,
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

    // Billing calculations
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    taxAmount: {
      type: Number,
      default: 5,
      min: 0,
    },

    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    grandTotal: {
      type: Number,
      required: true,
      min: 0,
    },

    // Payment information
    amountPaid: {
      type: Number,
      default: 0,
      min: 0,
    },

    balanceDue: {
      type: Number,
      default: 0,
      min: 0,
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
        "partially_refunded",
        "refunded",
      ],
      default: "pending",
    },

    // Payment history
    paymentHistory: [
      {
        amount: {
          type: Number,
          required: true,
          min: 0.01,
        },

        method: {
          type: String,
          enum: ["cash", "card", "online"],
          required: true,
        },

        transactionId: {
          type: String,
          default: "",
        },

        idempotencyKey: {
          type: String,
          default: "",
        },

        createdBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          default: null,
        },

        note: {
          type: String,
          default: "",
        },

        paidAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    amountRefunded: {
      type: Number,
      default: 0,
      min: 0,
    },

    refundHistory: [
      {
        amount: {
          type: Number,
          required: true,
          min: 0.01,
        },
        method: {
          type: String,
          enum: ["cash", "card", "online"],
          required: true,
        },
        transactionId: {
          type: String,
          default: "",
        },
        idempotencyKey: {
          type: String,
          required: true,
        },
        createdBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        note: {
          type: String,
          default: "",
        },
        refundedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    notes: {
      type: String,
      default: "",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

billSchema.index({ restaurantId: 1, createdAt: -1 });

// Generate unique bill number and calculate totals
billSchema.pre("validate", function () {
  if (!this.billNumber) {
    this.billNumber = `BILL-${Date.now()}-${Math.floor(
      Math.random() * 1000
    )}`;
  }

  // Fixed tax of Rs. 5
  this.taxAmount = 5;

  this.discountAmount = Math.max(0, Number(this.discountAmount) || 0);

  this.grandTotal = Math.max(
    0,
    Number(this.subtotal) + this.taxAmount - this.discountAmount
  );

  this.amountPaid = Math.max(0, Number(this.amountPaid) || 0);

  this.balanceDue = Math.max(0, this.grandTotal - this.amountPaid);

  this.amountRefunded = Math.max(
    0,
    this.refundHistory.reduce(
      (total, refund) => total + Number(refund.amount || 0),
      0
    )
  );

  if (this.amountRefunded >= this.amountPaid && this.amountPaid > 0) {
    this.paymentStatus = "refunded";
  } else if (this.amountRefunded > 0) {
    this.paymentStatus = "partially_refunded";
  } else if (this.amountPaid === 0) {
    this.paymentStatus = "pending";
  } else if (this.amountPaid >= this.grandTotal) {
    this.paymentStatus = "paid";
  } else {
    this.paymentStatus = "partially_paid";
  }
});

const Bill = mongoose.model("Bill", billSchema);

export default Bill;
