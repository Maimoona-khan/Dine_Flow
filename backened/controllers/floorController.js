
import Floor from "../models/Floor.js";
import Table from "../models/Table.js";

// Create Floor
export const createFloor = async (req, res) => {
  try {
    const { name, description, layout } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Floor name is required",
      });
    }

    const floor = await Floor.create({
      restaurantId: req.restaurantId,
      name,
      description,
      layout,
    });

    res.status(201).json({
      message: "Floor created successfully",
      floor,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get All Floors
// Get All Floors
export const getAllFloors = async (req, res) => {
  try {
    const floors = await Floor.find({
      restaurantId: req.restaurantId,
      isActive: true,
    }).sort({ createdAt: -1 });

    res.status(200).json(floors);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get Single Floor
export const getFloorById = async (req, res) => {
  try {
    const floor = await Floor.findOne({
      _id: req.params.id,
      restaurantId: req.restaurantId,
    });

    if (!floor) {
      return res.status(404).json({
        message: "Floor not found",
      });
    }

    res.status(200).json(floor);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Update Floor
export const updateFloor = async (req, res) => {
  try {
    const updates = {};
    for (const field of ["name", "description", "layout"]) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const floor = await Floor.findOneAndUpdate(
      { _id: req.params.id, restaurantId: req.restaurantId },
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!floor) {
      return res.status(404).json({
        message: "Floor not found",
      });
    }

    res.status(200).json({
      message: "Floor updated successfully",
      floor,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Activate / Deactivate Floor
export const updateFloorStatus = async (req, res) => {
  try {
    const floor = await Floor.findOne({
      _id: req.params.id,
      restaurantId: req.restaurantId,
    });

    if (!floor) {
      return res.status(404).json({
        message: "Floor not found",
      });
    }

    floor.isActive = !floor.isActive;

    await floor.save();

    res.status(200).json({
      message: "Floor status updated successfully",
      floor,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Delete Floor
export const deleteFloor = async (req, res) => {
  try {
    const floor = await Floor.findOne({
      _id: req.params.id,
      restaurantId: req.restaurantId,
    });

    if (!floor) {
      return res.status(404).json({
        message: "Floor not found",
      });
    }

    // Prevent deletion if floor contains tables
    const tablesExist = await Table.exists({
      floor: floor._id,
      restaurantId: req.restaurantId,
    });

    if (tablesExist) {
      return res.status(400).json({
        message: "Please delete all tables before deleting this floor",
      });
    }

    await floor.deleteOne();

    res.status(200).json({
      message: "Floor deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
