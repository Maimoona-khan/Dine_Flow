import Menu from "../models/Menu.js";
import Category from "../models/Category.js";

// Create category
export const createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required",
      });
    }

    const existingCategory = await Category.findOne({
      name: name.trim(),
      restaurantId: req.restaurantId,
    });

    if (existingCategory) {
      return res.status(400).json({
        success: false,
        message: "Category already exists",
      });
    }

    const category = await Category.create({
      restaurantId: req.restaurantId,
      name: name.trim(),
      description,
    });

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      category,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const listCategories = async (req, res, statusFilter = {}) => {
  try {
    const categories = await Category.find({
      restaurantId: req.restaurantId,
      isDeleted: { $ne: true },
      ...statusFilter,
    }).sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: categories.length,
      categories,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get active categories for menu and order workflows
export const getCategories = (req, res) =>
  listCategories(req, res, { isActive: true });

// Get active and inactive categories for category management
export const getAllCategories = (req, res) =>
  listCategories(req, res);

// Update category
export const updateCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    const category = await Category.findOne({
      _id: req.params.id,
      restaurantId: req.restaurantId,
      isDeleted: { $ne: true },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Category name cannot be empty",
        });
      }

      const duplicate = await Category.findOne({
        name: name.trim(),
        _id: { $ne: req.params.id },
        restaurantId: req.restaurantId,
      });

      if (duplicate) {
        return res.status(400).json({
          success: false,
          message: "Another category already uses this name",
        });
      }

      category.name = name.trim();
    }

    if (description !== undefined) {
      category.description = description;
    }

    await category.save();

    res.status(200).json({
      success: true,
      message: "Category updated successfully",
      category,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Activate / Deactivate category
export const updateCategoryStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    const category = await Category.findOneAndUpdate(
      {
        _id: req.params.id,
        restaurantId: req.restaurantId,
        isDeleted: { $ne: true },
      },
      { isActive },
      { new: true, runValidators: true }
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Category status updated successfully",
      category,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Soft delete category
export const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findOne({
      _id: req.params.id,
      restaurantId: req.restaurantId,
      isDeleted: { $ne: true },
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const linkedMenuItems = await Menu.countDocuments({
      category: category._id,
      restaurantId: req.restaurantId,
      isDeleted: { $ne: true },
    });

    if (linkedMenuItems > 0) {
      return res.status(400).json({
        success: false,
        message: "Move or delete menu items in this category first",
      });
    }

    category.isDeleted = true;
    category.deletedAt = new Date();
    category.isActive = false;

    await category.save();

    res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get deleted categories
export const getDeletedCategories = async (req, res) => {
  try {
    const categories = await Category.find({
      restaurantId: req.restaurantId,
      isDeleted: true,
    }).sort({ deletedAt: -1 });

    res.status(200).json({
      success: true,
      count: categories.length,
      categories,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Restore category
export const restoreCategory = async (req, res) => {
  try {
    const category = await Category.findOne({
      _id: req.params.id,
      restaurantId: req.restaurantId,
      isDeleted: true,
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Deleted category not found",
      });
    }

    category.isDeleted = false;
    category.deletedAt = null;
    category.isActive = true;

    await category.save();

    res.status(200).json({
      success: true,
      message: "Category restored successfully",
      category,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
