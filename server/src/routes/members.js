import { Router } from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import User from "../models/User.js";
import Membership from "../models/Membership.js";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/requireRole.js";
import { validate } from "../middleware/validate.js";
import { logActivity } from "../utils/activity.js";
import { COST } from "../utils/bcryptCost.js";

// Mounted at /api, so paths below include their full suffix.
const router = Router();
router.use(requireAuth);

// The :id in the URL must be the caller's own org. Anything else looks like "not found".
const ownOrgOnly = (req, res, next) =>
  req.params.id === req.orgId.toString() ? next() : res.status(404).json({ error: "Not found" });

const inviteSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().toLowerCase().email("Invalid email"),
  role: z.enum(["admin", "member"]).default("member"),
});

const roleSchema = z.object({ role: z.enum(["admin", "member"]) });

router.get("/organizations/:id/members", ownOrgOnly, async (req, res, next) => {
  try {
    const members = await Membership.find({ organizationId: req.orgId })
      .populate("userId", "name email status createdAt")
      .sort({ createdAt: 1 });
    res.json({ members });
  } catch (err) {
    next(err);
  }
});

// Simulated invite: creates the user with a temporary password shown ONCE.
router.post(
  "/organizations/:id/members",
  ownOrgOnly,
  requireRole("owner", "admin"),
  validate(inviteSchema),
  async (req, res, next) => {
    try {
      const { name, email, role } = req.body;

      if (role === "admin" && req.role !== "owner") {
        return res.status(403).json({ error: "Only the owner can invite admins" });
      }
      if (await User.exists({ email })) {
        return res.status(409).json({ error: "Validation failed", fields: { email: ["Email already in use"] } });
      }

      const tempPassword = crypto.randomBytes(9).toString("base64url");
      const user = await User.create({
        name,
        email,
        status: "invited",
        passwordHash: await bcrypt.hash(tempPassword, COST),
      });
      const membership = await Membership.create({ userId: user._id, organizationId: req.orgId, role });

      await logActivity(req, "member.invited", "membership", membership._id);
      res.status(201).json({ member: { ...membership.toObject(), userId: user }, tempPassword });
    } catch (err) {
      next(err);
    }
  }
);

// Role changes are owner-only. The owner's own role can't be changed.
router.patch("/members/:memberId/role", requireRole("owner"), validate(roleSchema), async (req, res, next) => {
  try {
    const target = await Membership.findOne({ _id: req.params.memberId, organizationId: req.orgId });
    if (!target) return res.status(404).json({ error: "Not found" });

    if (target.role === "owner") {
      return res.status(400).json({ error: "The owner's role can't be changed" });
    }

    target.role = req.body.role;
    await target.save();
    await logActivity(req, "member.role_changed", "membership", target._id);
    res.json({ member: target });
  } catch (err) {
    next(err);
  }
});

export default router;
