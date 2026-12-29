import mongoose from "mongoose";
import Table from "../models/Table.js";
import Floor from "../models/Floor.js";
// CREATE TABLE
export const createTable = async (req, res) => {
  try {
    const { floor, tableNumber, capacity, shape } = req.body;

    if (!floor || !tableNumber || !capacity) {
      return res.status(400).json({
        message: "Floor, table number and capacity are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(floor)) {
      return res.status(400).json({
        message: "Invalid floor ID.",
      });
    }

    const existingFloor = await Floor.findOne({
      _id: floor,
      restaurantId: req.restaurantId,
    });

if (!existingFloor || !existingFloor.isActive) {
  return res.status(404).json({
    message: "Floor not found or inactive.",
  });
}

    const table = await Table.create({
      restaurantId: req.restaurantId,
      floor,
      tableNumber: tableNumber.trim(),
      capacity: Number(capacity),
      shape: shape || "square",
    });

    const populatedTable = await Table.findById(table._id)
      .populate("floor", "name");

    return res.status(201).json({
      message: "Table created successfully.",
      table: populatedTable,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "This table number already exists on this floor.",
      });
    }

    return res.status(500).json({
      message: error.message,
    });
  }
};

// GET ALL TABLES
export const getAllTables = async (req, res) => {
  try {
    const tables = await Table.find({ restaurantId: req.restaurantId })
      .populate("floor", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      tables,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

// GET TABLES BY FLOOR
export const getTablesByFloor = async (req, res) => {
  try {
    const { floorId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(floorId)) {
      return res.status(400).json({
        message: "Invalid floor ID.",
      });
    }

    const tables = await Table.find({
      floor: floorId,
      restaurantId: req.restaurantId,
    })
      .populate("floor", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      tables,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

// GET SINGLE TABLE
export const getTableById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid table ID.",
      });
    }

    const table = await Table.findOne({
      _id: id,
      restaurantId: req.restaurantId,
    })
      .populate("floor", "name");

    if (!table) {
      return res.status(404).json({
        message: "Table not found.",
      });
    }

    return res.status(200).json({
      table,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

// UPDATE TABLE
export const updateTable = async (req, res) => {
  try {
    const { id } = req.params;
    const { floor, tableNumber, capacity, shape } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid table ID.",
      });
    }

    if (floor && !mongoose.Types.ObjectId.isValid(floor)) {
      return res.status(400).json({
        message: "Invalid floor ID.",
      });
    }

    if (floor) {
  const existingFloor = await Floor.findOne({
    _id: floor,
    restaurantId: req.restaurantId,
  });

  if (!existingFloor || !existingFloor.isActive) {
    return res.status(404).json({
      message: "Floor not found or inactive.",
    });
  }
}

    const table = await Table.findOne({
      _id: id,
      restaurantId: req.restaurantId,
    });

    if (!table) {
      return res.status(404).json({
        message: "Table not found.",
      });
    }

    if (floor !== undefined) table.floor = floor;
    if (tableNumber !== undefined) table.tableNumber = tableNumber.trim();
    if (capacity !== undefined) table.capacity = Number(capacity);
    if (shape !== undefined) table.shape = shape;

    await table.save();

    const updatedTable = await Table.findOne({
      _id: id,
      restaurantId: req.restaurantId,
    })
      .populate("floor", "name");

    return res.status(200).json({
      message: "Table updated successfully.",
      table: updatedTable,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "This table number already exists on this floor.",
      });
    }

    return res.status(500).json({
      message: error.message,
    });
  }
};

// UPDATE TABLE STATUS
export const updateTableStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "available",
      "occupied",
      "reserved",
      "cleaning",
    ];

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid table ID.",
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid table status.",
      });
    }

    const table = await Table.findOneAndUpdate(
      { _id: id, restaurantId: req.restaurantId },
      { status },
      { new: true, runValidators: true }
    ).populate("floor", "name");

    if (!table) {
      return res.status(404).json({
        message: "Table not found.",
      });
    }

    return res.status(200).json({
      message: "Table status updated successfully.",
      table,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

// DELETE TABLE
export const deleteTable = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid table ID.",
      });
    }

    const table = await Table.findOneAndDelete({
      _id: id,
      restaurantId: req.restaurantId,
    });

    if (!table) {
      return res.status(404).json({
        message: "Table not found.",
      });
    }

    return res.status(200).json({
      message: "Table deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};