import mongoose from "mongoose";
import AccessRole, { ACCESS_PAGES, PAGE_ACTIONS } from "../models/AccessRole.js";
import User from "../models/User.js";

const validateRole = ({ name, pages, permissions }) => {
  if (typeof name !== "string" || !name.trim() || name.trim().length > 50) {
    return "Role name is required and must be 50 characters or fewer";
  }
  if (permissions !== undefined) {
    if (
      !permissions ||
      typeof permissions !== "object" ||
      Array.isArray(permissions)
    ) {
      return "Select valid permissions for this role";
    }

    for (const [page, actions] of Object.entries(permissions)) {
      if (
        !ACCESS_PAGES.includes(page) ||
        !Array.isArray(actions) ||
        (actions.length > 0 && !actions.includes("view")) ||
        actions.some((action) => !PAGE_ACTIONS[page].includes(action))
      ) {
        return "Select valid permissions for this role";
      }
    }
    return null;
  }

  if (!Array.isArray(pages) || pages.some((page) => !ACCESS_PAGES.includes(page))) {
    return "Select valid pages for this role";
  }
  return null;
};

const normalizePermissions = (permissions) =>
  Object.fromEntries(
    Object.entries(permissions || {})
      .filter(([, actions]) => actions.length > 0)
      .map(([page, actions]) => [page, [...new Set(actions)]]),
  );

const getRoleFields = ({ name, pages, permissions }) => {
  if (permissions === undefined) {
    return { name: name.trim(), pages: [...new Set(pages)] };
  }

  const normalizedPermissions = normalizePermissions(permissions);
  return {
    name: name.trim(),
    pages: Object.keys(normalizedPermissions),
    permissions: normalizedPermissions,
  };
};

export const getAccessRoles = async (req, res) => {
  try {
    const roles = await AccessRole.find({ restaurantId: req.restaurantId }).sort({
      name: 1,
    });
    res.status(200).json({ success: true, roles, pages: ACCESS_PAGES });
  } catch (error) {
    console.error("Get access roles error:", error);
    res.status(500).json({ success: false, message: "Unable to fetch roles" });
  }
};

export const createAccessRole = async (req, res) => {
  try {
    const validationError = validateRole(req.body || {});
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const role = await AccessRole.create({
      restaurantId: req.restaurantId,
      ...getRoleFields(req.body),
    });
    res.status(201).json({ success: true, role });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A role with this name already exists",
      });
    }
    console.error("Create access role error:", error);
    res.status(500).json({ success: false, message: "Unable to create role" });
  }
};

export const updateAccessRole = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid role ID" });
    }

    const validationError = validateRole(req.body || {});
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const role = await AccessRole.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.restaurantId },
      getRoleFields(req.body),
      { new: true, runValidators: true }
    );
    if (!role) {
      return res.status(404).json({ success: false, message: "Role not found" });
    }
    res.status(200).json({ success: true, role });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A role with this name already exists",
      });
    }
    console.error("Update access role error:", error);
    res.status(500).json({ success: false, message: "Unable to update role" });
  }
};

export const deleteAccessRole = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid role ID" });
    }

    const role = await AccessRole.findOne({
      _id: req.params.id,
      restaurantId: req.restaurantId,
    });
    if (!role) {
      return res.status(404).json({ success: false, message: "Role not found" });
    }

    const assignedUsers = await User.exists({
      restaurantId: req.restaurantId,
      accessRole: role._id,
    });
    if (assignedUsers) {
      return res.status(409).json({
        success: false,
        message: "Reassign users before deleting this role",
      });
    }

    await role.deleteOne();
    res.status(200).json({ success: true, message: "Role deleted" });
  } catch (error) {
    console.error("Delete access role error:", error);
    res.status(500).json({ success: false, message: "Unable to delete role" });
  }
};
