import Activity from "../models/Activity.js";

// A failed log must never break the actual request.
export async function logActivity(req, action, entityType, entityId) {
  try {
    await Activity.create({
      organizationId: req.orgId,
      actorId: req.user.id,
      action,
      entityType,
      entityId,
    });
  } catch (err) {
    console.error("Activity log failed:", err.message);
  }
}
