import { Router } from "express";
import User from "../models/User.js";
import Organization from "../models/Organization.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const [user, organization] = await Promise.all([
      User.findById(req.user.id),
      Organization.findById(req.orgId),
    ]);
    res.json({ user, organization, role: req.role });
  } catch (err) {
    next(err);
  }
});

export default router;
