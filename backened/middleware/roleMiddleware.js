
import AccessRole, { PAGE_ACTIONS } from "../models/AccessRole.js";

const getDynamicPage = (requestUrl) => {
  if (requestUrl === "/api/admin/dashboard") return "dashboard";
  if (requestUrl === "/api/bills" || requestUrl.startsWith("/api/bills/")) {
    return "billing";
  }
  if (requestUrl === "/api/users" || requestUrl.startsWith("/api/users/")) {
    return "staff";
  }
  if (requestUrl.startsWith("/api/cash/expenses")) return "expenses";
  if (requestUrl.startsWith("/api/cash/")) return "cash";
  if (requestUrl === "/api/orders" || requestUrl.startsWith("/api/orders/")) {
    return "orders";
  }
  if (requestUrl.startsWith("/api/kitchen/")) return "kitchen";
  return null;
};

export const authorizeRoles = (...roles) => {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Please log in to continue.",
      });
    }

    if (roles.includes(req.user.role)) {
      return next();
    }

    const requestUrl = req.originalUrl.split("?")[0];
    const dynamicPage = getDynamicPage(requestUrl);

    if (req.user.accessRole && dynamicPage) {
      try {
        const role = await AccessRole.findOne({
          _id: req.user.accessRole,
          restaurantId: req.restaurantId,
        }).select("pages");
        if (role?.pages.includes(dynamicPage)) {
          return next();
        }
      } catch (error) {
        return next(error);
      }
    }

    return res.status(403).json({
      success: false,
      message: "You are not authorized to perform this action.",
    });
  };
};

export const authorizePage = (...pages) => async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Please log in to continue.",
      });
    }

    if (req.user.role === "admin") {
      return next();
    }

    let allowedPages;
    if (req.user.accessRole) {
      const role = await AccessRole.findOne({
        _id: req.user.accessRole,
        restaurantId: req.restaurantId,
      }).select("pages");
      allowedPages = role?.pages || [];
    } else {
      const defaultPages = {
        manager: [
          "dashboard", "menu", "categories", "floors", "orders", "kitchen",
          "billing", "cash", "expenses",
        ],
        staff: ["orders", "kitchen"],
        kitchen_head: ["kitchen"],
        customer: ["orders"],
      };
      allowedPages = defaultPages[req.user.role] || [];
    }

    if (!pages.some((page) => allowedPages.includes(page))) {
      return res.status(403).json({
        success: false,
        message: "Your assigned role does not allow access to this page.",
      });
    }

    return next();
  } catch (error) {
    return next(error);
  }
};

export const authorizeAction = (...grants) => async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Please log in to continue.",
      });
    }

    if (req.user.role === "admin") return next();

    let allowedPages;
    let permissions;
    if (req.user.accessRole) {
      const role = await AccessRole.findOne({
        _id: req.user.accessRole,
        restaurantId: req.restaurantId,
      }).select("pages permissions");
      allowedPages = role?.pages || [];
      const rolePermissions = role?.permissions;
      permissions =
        rolePermissions &&
        (rolePermissions.size > 0 ||
          Object.keys(rolePermissions).length > 0)
          ? rolePermissions
          : null;
    } else {
      const defaultPages = {
        manager: [
          "dashboard", "menu", "categories", "floors", "orders", "kitchen",
          "billing", "cash", "expenses",
        ],
        staff: ["orders", "kitchen"],
        kitchen_head: ["kitchen"],
        customer: ["orders"],
      };
      allowedPages = defaultPages[req.user.role] || [];
    }

    const isAllowed = grants.some(([page, action]) => {
      if (!allowedPages.includes(page)) return false;
      if (!permissions) return PAGE_ACTIONS[page]?.includes(action) === true;

      const pagePermissions =
        permissions.get?.(page) ?? permissions[page] ?? [];
      return pagePermissions.includes(action);
    });

    if (!isAllowed) {
      return res.status(403).json({
        success: false,
        message: "Your assigned role does not allow this action.",
      });
    }

    return next();
  } catch (error) {
    return next(error);
  }
};
