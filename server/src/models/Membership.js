import mongoose from "mongoose";

export const ROLES = ["owner", "admin", "member"];

const membershipSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    role: { type: String, enum: ROLES, default: "member", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

membershipSchema.index({ userId: 1, organizationId: 1 }, { unique: true });
membershipSchema.index({ organizationId: 1, role: 1 });

export default mongoose.model("Membership", membershipSchema);
