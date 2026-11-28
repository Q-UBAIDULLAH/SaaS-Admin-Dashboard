import { Router } from "express";
import { z } from "zod";
import Project from "../models/Project.js";
import { requireAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/requireRole.js";
import { validate } from "../middleware/validate.js";
import { logActivity } from "../utils/activity.js";

const router = Router();
router.use(requireAuth);

const STATUSES = ["active", "on_hold", "completed"];

const createSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  description: z.string().trim().max(1000).optional().default(""),
  status: z.enum(STATUSES).optional(),
});
const updateSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100).optional(),
  description: z.string().trim().max(1000).optional(),
  status: z.enum(STATUSES).optional(),
});

const listSchema = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(STATUSES).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

router.get("/", validate(listSchema, "query"), async (req, res, next) => {
  try {
    const { q, status, page, limit } = req.query;
    const filter = { organizationId: req.orgId };
    if (status) filter.status = status;
    if (q) filter.name = { $regex: escapeRegex(q), $options: "i" };

    const [items, total] = await Promise.all([
      Project.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("createdBy", "name"),
      Project.countDocuments(filter),
    ]);

    res.json({ items, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
});

router.post("/", validate(createSchema), async (req, res, next) => {
  try {
    const project = await Project.create({
      ...req.body,
      organizationId: req.orgId, // from the server, never the body
      createdBy: req.user.id,
    });
    await logActivity(req, "project.created", "project", project._id);
    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
});

// Members can edit only their own projects; admins/owners can edit any.
router.patch("/:id", validate(updateSchema), async (req, res, next) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, organizationId: req.orgId });
    if (!project) return res.status(404).json({ error: "Not found" });

    if (req.role === "member" && project.createdBy.toString() !== req.user.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    Object.assign(project, req.body);
    await project.save();
    await logActivity(req, "project.updated", "project", project._id);
    res.json({ project });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", requireRole("owner", "admin"), async (req, res, next) => {
  try {
    const project = await Project.findOneAndDelete({ _id: req.params.id, organizationId: req.orgId });
    if (!project) return res.status(404).json({ error: "Not found" });
    await logActivity(req, "project.deleted", "project", project._id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
