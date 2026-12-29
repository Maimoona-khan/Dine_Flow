
import mongoose from "mongoose";

const menuSchema = new mongoose.Schema(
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
      trim: true,
      default: "",
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },
    outsidePrice: {
      type: Number,
      min: 0,
    },

    // Enable different sizes and prices
    sizesEnabled: {
      type: Boolean,
      default: false,
    },

    // Pizza sizes
    sizes: [
      {
        name: {
          type: String,
          trim: true,
          required: true,
        },
        price: {
          type: Number,
          required: true,
          min: 0,
        },
        outsidePrice: {
          type: Number,
          min: 0,
        },
      },
    ],

    // Optional paid add-ons
    addons: [
      {
        name: {
          type: String,
          trim: true,
          required: true,
        },
        price: {
          type: Number,
          required: true,
          min: 0,
        },
      },
    ],

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },

    image: {
      type: String,
      default: "",
    },

    isAvailable: {
      type: Boolean,
      default: true,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },

    deletedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

menuSchema.index({ restaurantId: 1 });

const Menu = mongoose.model("Menu", menuSchema);

export default Menu;
