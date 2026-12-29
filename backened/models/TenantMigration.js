import mongoose from "mongoose";

const tenantMigrationSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true,
    unique: true,
  },
  completedAt: {
    type: Date,
    default: Date.now,
  },
});

const TenantMigration = mongoose.model("TenantMigration", tenantMigrationSchema);

export default TenantMigration;
