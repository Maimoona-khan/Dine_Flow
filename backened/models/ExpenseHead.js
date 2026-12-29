import mongoose from "mongoose";

const expenseHeadSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      immutable: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
  },
  { timestamps: true }
);

expenseHeadSchema.index({ restaurantId: 1, name: 1 }, { unique: true });

const ExpenseHead = mongoose.model("ExpenseHead", expenseHeadSchema);

export default ExpenseHead;
