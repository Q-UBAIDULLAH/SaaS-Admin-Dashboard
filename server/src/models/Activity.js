import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true }, // e.g. "project.created"
    entityType: { type: String, required: true },
    entityId: { type: mongoose.Schema.Types.ObjectId },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

activitySchema.index({ organizationId: 1, createdAt: -1 });

export default mongoose.model("Activity", activitySchema);
