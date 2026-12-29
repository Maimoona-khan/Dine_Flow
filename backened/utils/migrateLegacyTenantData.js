import Restaurant from "../models/Restaurant.js";
import User from "../models/User.js";
import Category from "../models/Category.js";
import Menu from "../models/Menu.js";
import Floor from "../models/Floor.js";
import Table from "../models/Table.js";
import Order from "../models/Order.js";
import Bill from "../models/Bill.js";
import TenantMigration from "../models/TenantMigration.js";

const tenantModels = [User, Category, Menu, Floor, Table, Order, Bill];

const migrateLegacyTenantData = async () => {
  await Promise.all([
    Restaurant.init(),
    Category.init(),
    TenantMigration.init(),
  ]);

  if (await TenantMigration.exists({ key: "restaurant-tenancy-v1" })) {
    return;
  }

  const categoryIndexes = await Category.collection.indexes();
  if (categoryIndexes.some((index) => index.name === "name_1")) {
    await Category.collection.dropIndex("name_1");
    await Category.createIndexes();
  }

  const legacyRecordCounts = await Promise.all(
    tenantModels.map((Model) =>
      Model.countDocuments({
        $or: [{ restaurantId: { $exists: false } }, { restaurantId: null }],
      })
    )
  );

  if (legacyRecordCounts.some((count) => count > 0)) {
    let legacyRestaurant;
    try {
      legacyRestaurant = await Restaurant.findOneAndUpdate(
        { slug: "legacy-dineflow-restaurant" },
        {
          $setOnInsert: {
            name: "DineFlow Restaurant",
            slug: "legacy-dineflow-restaurant",
          },
        },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
    } catch (error) {
      if (error.code !== 11000) throw error;
      legacyRestaurant = await Restaurant.findOne({
        slug: "legacy-dineflow-restaurant",
      });
    }
    if (!legacyRestaurant) {
      throw new Error("Unable to create or locate the legacy restaurant.");
    }

    await Promise.all(
      tenantModels.map((Model) =>
        Model.updateMany(
          {
            $or: [
              { restaurantId: { $exists: false } },
              { restaurantId: null },
            ],
          },
          { $set: { restaurantId: legacyRestaurant._id } }
        )
      )
    );
  }

  try {
    await TenantMigration.create({ key: "restaurant-tenancy-v1" });
  } catch (error) {
    if (error.code !== 11000) throw error;
  }
};

export default migrateLegacyTenantData;
