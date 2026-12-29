
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },
    name: {
      type: String,
      required: false,
      default: "Administrator",
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    phone: {
      type: String,
      required: false,
      default: "",
      trim: true,
    },

    role: {
      type: String,
      enum: ["admin", "customer", "manager", "staff", "kitchen_head"],
      required: true,
      default: "staff",
    },
    accessRole: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AccessRole",
      default: null,
    },

    isActive: {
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
  {
    timestamps: true,
  }
);

userSchema.index({ restaurantId: 1 });

const User = mongoose.model("User", userSchema);

export default User;
