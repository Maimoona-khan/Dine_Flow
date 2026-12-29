import User from "../models/User.js";
import bcrypt from "bcryptjs";

export const createAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide name, email, and password",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newAdmin = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: "",
      role: "admin",
      restaurantId: req.restaurantId,
      isActive: true,
      isDeleted: false,
      deletedAt: null,
    });

    return res.status(201).json({
      success: true,
      message: "Admin account created successfully",
      admin: {
        id: newAdmin._id,
        name: newAdmin.name,
        email: newAdmin.email,
        role: newAdmin.role,
      },
    });
  } catch (error) {
    console.error("Create Admin Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while creating Admin",
    });
  }
};

export const getAllAdmins = async (req, res) => {
  try {
    const admins = await User.find({
      role: "admin",
      isDeleted: false,
      restaurantId: req.restaurantId,
    })
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: admins.length,
      admins,
    });
  } catch (error) {
    console.error("Get All Admins Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching Admins",
    });
  }
};


export const deleteAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    const admin = await User.findOne({
      _id: id,
      role: "admin",
      isDeleted: false,
      restaurantId: req.restaurantId,
    });

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin not found",
      });
    }

    admin.isDeleted = true;
    admin.deletedAt = new Date();

    await admin.save();

    return res.status(200).json({
      success: true,
      message: "Admin deleted successfully",
    });
  } catch (error) {
    console.error("Delete Admin Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting Admin",
    });
  }
};



export const getDeletedAdmins = async (req, res) => {
  try {
    const admins = await User.find({
      role: "admin",
      isDeleted: true,
      restaurantId: req.restaurantId,
    })
      .select("-password")
      .sort({ deletedAt: -1 });

    return res.status(200).json({
      success: true,
      count: admins.length,
      admins,
    });

  } catch (error) {
    console.error("Get Deleted Admins Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching deleted Admins",
    });
  }
};


export const restoreAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    const admin = await User.findOne({
      _id: id,
      role: "admin",
      isDeleted: true,
      restaurantId: req.restaurantId,
    });

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Deleted admin not found",
      });
    }

    // Check whether another account uses this email
    const existingUser = await User.findOne({
      email: admin.email,
      _id: { $ne: admin._id },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Another account is already using this email",
      });
    }

    admin.isDeleted = false;
    admin.deletedAt = null;
    admin.isActive = true;

    await admin.save();

    return res.status(200).json({
      success: true,
      message: "Admin restored successfully",
    });

  } catch (error) {
    console.error("Restore Admin Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while restoring Admin",
    });
  }
};



