import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    status: { type: String, enum: ["active", "on_hold", "completed"], default: "active" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

projectSchema.index({ organizationId: 1, createdAt: -1 });
projectSchema.index({ organizationId: 1, status: 1 });
projectSchema.index({ organizationId: 1, name: 1 });

export default mongoose.model("Project", projectSchema);
