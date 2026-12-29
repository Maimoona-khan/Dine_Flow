
import mongoose from "mongoose";

const floorSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    // Dimensions of the visual floor layout
    layout: {
      width: {
        type: Number,
        default: 1000,
      },
      height: {
        type: Number,
        default: 700,
      },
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

floorSchema.index({ restaurantId: 1 });

const Floor = mongoose.model("Floor", floorSchema);

export default Floor;
