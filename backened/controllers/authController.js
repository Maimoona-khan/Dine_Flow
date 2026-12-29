import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import Restaurant from "../models/Restaurant.js";
import AccessRole from "../models/AccessRole.js";
import { randomUUID } from "crypto";

// Register a Manager, Staff member, or Kitchen Head
export const registerUser = async (req, res) => {
  try {
    const { name, email, password, phone, role, accessRoleId } = req.body;

    // 1. Check required fields
    if (!name || !email || !password || !phone || !role) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // 2. Allow only supported non-admin team roles
    if (!["manager", "staff", "kitchen_head"].includes(role)) {
      return res.status(403).json({
        success: false,
        message: "Invalid role selection",
      });
    }
    if (
      req.user.role !== "admin" &&
      !["staff", "kitchen_head"].includes(role)
    ) {
      return res.status(403).json({
        success: false,
        message: "Only administrators can create manager accounts",
      });
    }

    let accessRole = null;
    if (accessRoleId) {
      if (!mongoose.isValidObjectId(accessRoleId)) {
        return res.status(400).json({
          success: false,
          message: "Selected access role ID is invalid",
        });
      }
      accessRole = await AccessRole.findOne({
        _id: accessRoleId,
        restaurantId: req.restaurantId,
      });
      if (!accessRole) {
        return res.status(400).json({
          success: false,
          message: "Selected access role was not found",
        });
      }
    }

    // 3. Check if email already exists
    const existingUser = await User.findOne({
      email: email.toLowerCase(),
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    // 4. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 5. Create new user
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role,
      accessRole: accessRole?._id || null,
      restaurantId: req.restaurantId,
    });
    await newUser.populate("accessRole", "name pages permissions");

    // 6. Send response
    return res.status(201).json({
      success: true,
      message: `${role} registered successfully`,
      user: {
        _id: newUser._id,
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        role: newUser.role,
        accessRole: newUser.accessRole,
        isActive: newUser.isActive,
      },
    });

  } catch (error) {
    console.error("Registration Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during registration",
    });
  }
};

// Main role-based login
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
      role: { $in: ["admin", "manager", "staff", "kitchen_head"] },
      isDeleted: { $ne: true },
    }).populate("accessRole", "name pages permissions");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        accessRole: user.accessRole,
      },
    });
  } catch (error) {
    console.error("Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during login",
    });
  }
};


export const loginCustomer = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const customer = await User.findOne({
      email: email.trim().toLowerCase(),
      role: "customer",
    });

    if (!customer) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!customer.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive",
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      customer.password
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      {
        id: customer._id,
        role: customer.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      success: true,
      message: "Customer login successful",
      token,
      user: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        role: customer.role,
      },
    });
  } catch (error) {
    console.error("Customer Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during customer login",
    });
  }
};



// Initial administrator setup
export const getSetupStatus = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      registrationAvailable: true,
    });
  } catch (error) {
    console.error("Setup status error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to check setup status",
    });
  }
};

export const registerAdmin = async (req, res) => {
  try {
    const { email, password, restaurantName } = req.body;

    if (
      !email ||
      !password ||
      typeof restaurantName !== "string" ||
      !restaurantName.trim() ||
      restaurantName.trim().length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Restaurant name, email and password are required",
      });
    }

    if (password.length < 12) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 12 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
 const { restaurant, admin } = await mongoose.connection.transaction(
   async (session) => {
     const [createdRestaurant] = await Restaurant.create(
       [
         {
           name: restaurantName.trim(),
           slug: `${restaurantName
             .trim()
             .toLowerCase()
             .replace(/[^a-z0-9]+/g, "-")
             .replace(/^-|-$/g, "")
             .slice(0, 40)}-${randomUUID().slice(0, 8)}`,
         },
       ],
       { session }
     );
     const [createdAdmin] = await User.create(
       [
         {
           name: "Restaurant Admin",
           email: normalizedEmail,
           password: hashedPassword,
           phone: "",
           role: "admin",
           restaurantId: createdRestaurant._id,
           isActive: true,
           isDeleted: false,
           deletedAt: null,
         },
       ],
       { session }
     );
     return { restaurant: createdRestaurant, admin: createdAdmin };
   }
 );

    return res.status(201).json({
      success: true,
      message: "Admin account created successfully",
      user: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        restaurantId: restaurant._id,
        restaurantName: restaurant.name,
      },
    });
  } catch (error) {
    console.error("Admin registration error:", error);
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email is already registered.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Server error during admin registration",
    });
  }
};

export const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

 const user = await User.findOne({
  email: email.trim().toLowerCase(),
  role: "admin",
  isDeleted: { $ne: true },
}).populate("accessRole", "name pages permissions");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        accessRole: user.accessRole,
      },
    });
  } catch (error) {
    console.error("Admin login error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error during login",
    });
  }
};



// Get all Managers, Staff, and Kitchen Heads
export const getAllUsers = async (req, res) => {
  try {
    const visibleRoles =
      req.user.role === "admin"
        ? ["manager", "staff", "kitchen_head"]
        : ["staff", "kitchen_head"];
    const users = await User.find({
      restaurantId: req.restaurantId,
      role: { $in: visibleRoles },
    })
      .select("-password")
      .populate("accessRole", "name pages permissions")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error("Get users error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching users",
    });
  }
};



export const updateAdminStatus = async (req, res) => {
  try {
    const { isActive } = req.body;
    const { id } = req.params;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid account status",
      });
    }

    // Find the Admin account
    const admin = await User.findOne({
      _id: id,
      role: "admin",
      restaurantId: req.restaurantId,
    });

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin account not found",
      });
    }

    // Prevent an Admin from deactivating their own account
    if (admin._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot deactivate your own account",
      });
    }

    admin.isActive = isActive;
    await admin.save();

    return res.status(200).json({
      success: true,
      message: `Admin account ${
        isActive ? "activated" : "deactivated"
      } successfully`,
    });
  } catch (error) {
    console.error("Update Admin Status Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating Admin status",
    });
  }
};



export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const visibleRoles =
      req.user.role === "admin"
        ? ["manager", "staff", "kitchen_head"]
        : ["staff", "kitchen_head"];
    const user = await User.findOne({
      _id: id,
      role: { $in: visibleRoles },
      restaurantId: req.restaurantId,
    }).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Get user error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching user",
    });
  }
};



export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, phone, role, accessRoleId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const allowedRoles =
      req.user.role === "admin"
        ? ["manager", "staff", "kitchen_head"]
        : ["staff", "kitchen_head"];
    const user = await User.findOne({
      _id: id,
      role: { $in: allowedRoles },
      restaurantId: req.restaurantId,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (
      req.user.role !== "admin" &&
      (role !== undefined || accessRoleId !== undefined)
    ) {
      return res.status(403).json({
        success: false,
        message: "Only administrators can change a user's role or access.",
      });
    }

    if (role && !["manager", "staff", "kitchen_head"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role",
      });
    }

    if (accessRoleId !== undefined) {
      if (accessRoleId === null || accessRoleId === "") {
        user.accessRole = null;
      } else {
        if (!mongoose.isValidObjectId(accessRoleId)) {
          return res.status(400).json({
            success: false,
            message: "Selected access role ID is invalid",
          });
        }
        const accessRole = await AccessRole.findOne({
          _id: accessRoleId,
          restaurantId: req.restaurantId,
        });
        if (!accessRole) {
          return res.status(400).json({
            success: false,
            message: "Selected access role was not found",
          });
        }
        user.accessRole = accessRole._id;
      }
    }

    if (email) {
      const normalizedEmail = email.trim().toLowerCase();

      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: id },
      });

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: "Email already registered",
        });
      }

      user.email = normalizedEmail;
    }

    if (name !== undefined) user.name = name.trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (role) user.role = role;

    await user.save();
    await user.populate("accessRole", "name pages permissions");

    return res.status(200).json({
      success: true,
      message: "User updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        accessRole: user.accessRole,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("Update user error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating user",
    });
  }
};



export const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    const user = await User.findOne({
      _id: id,
      role: { $in: ["manager", "staff", "kitchen_head"] },
      restaurantId: req.restaurantId,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.isActive = isActive;

    await user.save();

    return res.status(200).json({
      success: true,
      message: isActive
        ? "User activated successfully"
        : "User deactivated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("Update user status error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating user status",
    });
  }
};


export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const deletableRoles =
      req.user.role === "admin"
        ? ["manager", "staff", "kitchen_head"]
        : ["staff", "kitchen_head"];
    const user = await User.findOneAndDelete({
      _id: id,
      role: { $in: deletableRoles },
      restaurantId: req.restaurantId,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    console.error("Delete user error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting user",
    });
  }
};



// Customer Self Registration
export const registerCustomer = async (req, res) => {
  try {
    const { name, email, password, phone, restaurantId } = req.body;

    // Check required fields
    if (!name || !email || !password || !mongoose.isValidObjectId(restaurantId)) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password and a valid restaurant are required",
      });
    }

    const restaurant = await Restaurant.findOne({
      _id: restaurantId,
      isActive: true,
    });
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: "Restaurant not found or inactive",
      });
    }

    // Normalize email
    const normalizedEmail = email.trim().toLowerCase();

    // Check existing email
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create customer
    const customer = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone?.trim() || "",
      role: "customer",
      restaurantId: restaurant._id,
      isActive: true,
    });

    return res.status(201).json({
      success: true,
      message: "Customer registered successfully",
      user: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        role: customer.role,
      },
    });

  } catch (error) {
    console.error("Customer Registration Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error during customer registration",
    });
  }
};


