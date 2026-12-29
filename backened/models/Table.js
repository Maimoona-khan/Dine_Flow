import mongoose from "mongoose";

const tableSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },
    floor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Floor",
      required: true,
    },

    tableNumber: {
      type: String,
      required: true,
      trim: true,
    },

    capacity: {
      type: Number,
      required: true,
      min: 1,
      max: 30,
    },

    shape: {
      type: String,
      enum: ["square", "round", "rectangle"],
      default: "square",
    },

    status: {
      type: String,
      enum: ["available", "occupied", "reserved", "cleaning"],
      default: "available",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

tableSchema.index(
  { floor: 1, tableNumber: 1 },
  { unique: true }
);
tableSchema.index({ restaurantId: 1 });

const Table = mongoose.model("Table", tableSchema);

export default Table;