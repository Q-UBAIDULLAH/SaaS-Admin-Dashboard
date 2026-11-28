import { Router } from "express";
import Membership from "../models/Membership.js";
import Project from "../models/Project.js";
import Activity from "../models/Activity.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const organizationId = req.orgId;
    const [totalMembers, activeProjects, totalProjects, recentActivity] = await Promise.all([
      Membership.countDocuments({ organizationId }),
      Project.countDocuments({ organizationId, status: "active" }),
      Project.countDocuments({ organizationId }),
      Activity.find({ organizationId }).sort({ createdAt: -1 }).limit(10).populate("actorId", "name"),
    ]);
    res.json({ totalMembers, activeProjects, totalProjects, recentActivity });
  } catch (err) {
    next(err);
  }
});

export default router;
