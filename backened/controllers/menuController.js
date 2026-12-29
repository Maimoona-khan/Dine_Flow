
import Menu from "../models/Menu.js";
import Category from "../models/Category.js";

// Add menu item
export const createMenuItem = async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      outsidePrice,
      category,
      image,
      sizesEnabled,
      sizes,
      addons,
    } = req.body;

    if (!name || price === undefined || !category) {
      return res.status(400).json({
        success: false,
        message: "Name, price and category are required",
      });
    }

    if (!Number.isFinite(Number(price)) || Number(price) < 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid price",
      });
    }

    const selectedOutsidePrice =
      outsidePrice === undefined ? Number(price) : Number(outsidePrice);
    if (
      !Number.isFinite(selectedOutsidePrice) ||
      selectedOutsidePrice < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid takeaway price",
      });
    }

    const existingCategory = await Category.findOne({
      _id: category,
      restaurantId: req.restaurantId,
      isDeleted: false,
      isActive: true,
    });

    if (!existingCategory) {
      return res.status(400).json({
        success: false,
        message: "Invalid or inactive category",
      });
    }

    // Validate sizes
    if (sizesEnabled) {
      if (!Array.isArray(sizes) || sizes.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Please provide at least one size",
        });
      }

      const invalidSize = sizes.some(
        (size) =>
          !size.name?.trim() ||
          size.price === undefined ||
          !Number.isFinite(Number(size.price)) ||
          Number(size.price) < 0 ||
          (size.outsidePrice !== undefined &&
            (!Number.isFinite(Number(size.outsidePrice)) ||
              Number(size.outsidePrice) < 0))
      );

      if (invalidSize) {
        return res.status(400).json({
          success: false,
          message: "Please provide valid size names and prices",
        });
      }
    }

    // Validate add-ons
    const safeAddons = Array.isArray(addons) ? addons : [];

    const invalidAddon = safeAddons.some(
      (addon) =>
        !addon.name?.trim() ||
        addon.price === undefined ||
        !Number.isFinite(Number(addon.price)) ||
        Number(addon.price) < 0
    );

    if (invalidAddon) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid add-on names and prices",
      });
    }

    const menuItem = await Menu.create({
      restaurantId: req.restaurantId,
      name: name.trim(),
      description,
      price: Number(price),
      outsidePrice: selectedOutsidePrice,
      category,
      image,

      sizesEnabled: Boolean(sizesEnabled),

      sizes: sizesEnabled
        ? sizes.map((size) => ({
            name: size.name.trim(),
            price: Number(size.price),
            outsidePrice:
              size.outsidePrice === undefined
                ? Number(size.price)
                : Number(size.outsidePrice),
          }))
        : [],

      addons: safeAddons.map((addon) => ({
        name: addon.name.trim(),
        price: Number(addon.price),
      })),
    });

    res.status(201).json({
      success: true,
      message: "Menu item created successfully",
      menuItem,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get all active menu items
export const getMenuItems = async (req, res) => {
  try {
    const menuItems = await Menu.find({
      restaurantId: req.restaurantId,
      isDeleted: { $ne: true },
    })
      .populate("category", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: menuItems.length,
      menuItems,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update menu item
export const updateMenuItem = async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      outsidePrice,
      category,
      image,
      sizesEnabled,
      sizes,
      addons,
    } = req.body;

    const menuItem = await Menu.findOne({
      _id: req.params.id,
      restaurantId: req.restaurantId,
      isDeleted: { $ne: true },
    });

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found",
      });
    }

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Item name cannot be empty",
        });
      }

      menuItem.name = name.trim();
    }

    if (description !== undefined) {
      menuItem.description = description;
    }

    if (price !== undefined) {
      if (!Number.isFinite(Number(price)) || Number(price) < 0) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid price",
        });
      }

      menuItem.price = Number(price);
    }

    if (outsidePrice !== undefined) {
      if (
        !Number.isFinite(Number(outsidePrice)) ||
        Number(outsidePrice) < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid takeaway price",
        });
      }

      menuItem.outsidePrice = Number(outsidePrice);
    }

    if (category !== undefined) {
      const existingCategory = await Category.findOne({
        _id: category,
        restaurantId: req.restaurantId,
        isDeleted: false,
        isActive: true,
      });

      if (!existingCategory) {
        return res.status(400).json({
          success: false,
          message: "Invalid or inactive category",
        });
      }

      menuItem.category = category;
    }

    if (image !== undefined) {
      menuItem.image = image;
    }

    // Update size options
    if (sizesEnabled !== undefined) {
      menuItem.sizesEnabled = Boolean(sizesEnabled);

      if (!sizesEnabled) {
        menuItem.sizes = [];
      } else {
        if (!Array.isArray(sizes) || sizes.length === 0) {
          return res.status(400).json({
            success: false,
            message: "Please provide at least one size",
          });
        }

        const invalidSize = sizes.some(
          (size) =>
            !size.name?.trim() ||
            size.price === undefined ||
            !Number.isFinite(Number(size.price)) ||
            Number(size.price) < 0 ||
            (size.outsidePrice !== undefined &&
              (!Number.isFinite(Number(size.outsidePrice)) ||
                Number(size.outsidePrice) < 0))
        );

        if (invalidSize) {
          return res.status(400).json({
            success: false,
            message: "Please provide valid size names and prices",
          });
        }

        menuItem.sizes = sizes.map((size) => ({
          name: size.name.trim(),
          price: Number(size.price),
          outsidePrice:
            size.outsidePrice === undefined
              ? Number(size.price)
              : Number(size.outsidePrice),
        }));
      }
    }

    // Update add-ons
    if (addons !== undefined) {
      if (!Array.isArray(addons)) {
        return res.status(400).json({
          success: false,
          message: "Add-ons must be an array",
        });
      }

      const invalidAddon = addons.some(
        (addon) =>
          !addon.name?.trim() ||
          addon.price === undefined ||
          !Number.isFinite(Number(addon.price)) ||
          Number(addon.price) < 0
      );

      if (invalidAddon) {
        return res.status(400).json({
          success: false,
          message: "Please provide valid add-on names and prices",
        });
      }

      menuItem.addons = addons.map((addon) => ({
        name: addon.name.trim(),
        price: Number(addon.price),
      }));
    }

    await menuItem.save();

    res.status(200).json({
      success: true,
      message: "Menu item updated successfully",
      menuItem,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Soft delete menu item
export const deleteMenuItem = async (req, res) => {
  try {
    const menuItem = await Menu.findOne({
      _id: req.params.id,
      restaurantId: req.restaurantId,
      isDeleted: { $ne: true },
    });

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found",
      });
    }

    menuItem.isDeleted = true;
    menuItem.deletedAt = new Date();

    await menuItem.save();

    res.status(200).json({
      success: true,
      message: "Menu item deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get deleted menu items
export const getDeletedMenuItems = async (req, res) => {
  try {
    const menuItems = await Menu.find({
      restaurantId: req.restaurantId,
      isDeleted: true,
    })
      .populate("category", "name")
      .sort({ deletedAt: -1 });

    res.status(200).json({
      success: true,
      count: menuItems.length,
      menuItems,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Restore menu item
export const restoreMenuItem = async (req, res) => {
  try {
    const menuItem = await Menu.findOne({
      _id: req.params.id,
      restaurantId: req.restaurantId,
      isDeleted: true,
    });

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: "Deleted menu item not found",
      });
    }

    const category = await Category.findOne({
      _id: menuItem.category,
      restaurantId: req.restaurantId,
      isDeleted: false,
      isActive: true,
    });

    if (!category) {
      return res.status(400).json({
        success: false,
        message: "Restore the item's category first",
      });
    }

    menuItem.isDeleted = false;
    menuItem.deletedAt = null;

    await menuItem.save();

    res.status(200).json({
      success: true,
      message: "Menu item restored successfully",
      menuItem,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update item availability
export const updateMenuAvailability = async (req, res) => {
  try {
    const { isAvailable } = req.body;

    if (typeof isAvailable !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isAvailable must be true or false",
      });
    }

    const menuItem = await Menu.findOneAndUpdate(
      {
        _id: req.params.id,
        restaurantId: req.restaurantId,
        isDeleted: { $ne: true },
      },
      { isAvailable },
      { new: true, runValidators: true }
    );

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Availability updated successfully",
      menuItem,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
