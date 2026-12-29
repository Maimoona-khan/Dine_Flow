import mongoose from "mongoose";

const cashSetupSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      immutable: true,
    },
    openingBalance: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },
    setupDate: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    isLocked: {
      type: Boolean,
      default: true,
      immutable: true,
    },
  },
  { timestamps: true }
);

cashSetupSchema.index({ restaurantId: 1 }, { unique: true });

cashSetupSchema.pre(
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
  function rejectCashSetupMutation() {
    throw new Error("Opening cash setup is permanent and cannot be changed.");
  }
);

const CashSetup = mongoose.model("CashSetup", cashSetupSchema);

export default CashSetup;
