import mongoose from "mongoose";

const cashTransactionSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      immutable: true,
    },
    type: {
      type: String,
      enum: ["in", "out"],
      required: true,
      immutable: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
      immutable: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      immutable: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
      immutable: true,
    },
    referenceType: {
      type: String,
      enum: ["bill_payment", "bill_refund", "order_payment", "expense"],
      required: true,
      immutable: true,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
      immutable: true,
    },
    sourceKey: {
      type: String,
      required: true,
      immutable: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    date: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  { timestamps: true }
);

cashTransactionSchema.index(
  { restaurantId: 1, sourceKey: 1 },
  { unique: true }
);
cashTransactionSchema.index({ restaurantId: 1, date: -1 });
cashTransactionSchema.index({ restaurantId: 1, type: 1, date: -1 });

cashTransactionSchema.pre(
  [
    "findOneAndUpdate",
    "findOneAndReplace",
    "replaceOne",
    "updateOne",
    "updateMany",
    "findOneAndDelete",
    "deleteOne",
    "deleteMany",
  ],
  function rejectCashTransactionMutation() {
    throw new Error("Cash transactions are append-only and cannot be changed.");
  }
);

const CashTransaction = mongoose.model(
  "CashTransaction",
  cashTransactionSchema
);

export default CashTransaction;
