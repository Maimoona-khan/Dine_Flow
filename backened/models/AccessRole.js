import mongoose from "mongoose";

export const ACCESS_PAGES = [
  "dashboard",
  "menu",
  "categories",
  "floors",
  "staff",
  "orders",
  "kitchen",
  "billing",
  "cash",
  "expenses",
];

export const PAGE_ACTIONS = {
  dashboard: ["view"],
  menu: ["view", "add", "edit", "delete", "availability", "restore"],
  categories: ["view", "add", "edit", "delete", "status", "restore"],
  floors: ["view", "add", "edit", "delete", "status"],
  staff: ["view", "add", "edit", "delete", "status"],
  orders: ["view", "add", "edit", "cancel", "delete", "payment"],
  kitchen: ["view", "status"],
  billing: ["view", "add", "payment", "refund"],
  cash: ["view", "add", "configure"],
  expenses: ["view", "add"],
};

const ACCESS_ACTIONS = [...new Set(Object.values(PAGE_ACTIONS).flat())];

const accessRoleSchema = new mongoose.Schema(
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
    pages: {
      type: [{ type: String, enum: ACCESS_PAGES }],
      default: [],
    },
    permissions: {
      type: Map,
      of: [{ type: String, enum: ACCESS_ACTIONS }],
      default: {},
    },
  },
  { timestamps: true }
);

accessRoleSchema.index({ restaurantId: 1, name: 1 }, { unique: true });

const AccessRole = mongoose.model("AccessRole", accessRoleSchema);

export default AccessRole;
