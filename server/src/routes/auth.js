import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import User from "../models/User.js";
import Organization from "../models/Organization.js";
import Membership from "../models/Membership.js";
import { validate } from "../middleware/validate.js";
import { setAuthCookie, clearAuthCookie } from "../utils/token.js";
import { COST } from "../utils/bcryptCost.js";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { error: "Too many attempts, try again later" },
  skip: () => process.env.NODE_ENV === "test",
});

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().toLowerCase().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  organizationName: z.string().trim().min(2, "Organization name is required"),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
});

// Register = User + Organization + Owner membership
router.post("/register", validate(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password, organizationName } = req.body;

    if (await User.exists({ email })) {
      return res.status(409).json({ error: "Validation failed", fields: { email: ["Email already in use"] } });
    }

    const passwordHash = await bcrypt.hash(password, COST);
    const user = await User.create({ name, email, passwordHash });

    try {
      const org = await Organization.create({ name: organizationName, ownerId: user._id });
      await Membership.create({ userId: user._id, organizationId: org._id, role: "owner" });
    } catch (err) {
      await User.deleteOne({ _id: user._id }); // stay consistent without needing a replica set
      throw err;
    }

    setAuthCookie(res, user._id.toString());
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

const DUMMY_HASH = bcrypt.hashSync("dummy-password", COST);

router.post("/login", loginLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    // Compare even when the user doesn't exist so timing doesn't reveal valid emails.
    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !ok) return res.status(401).json({ error: "Invalid email or password" });

    if (user.status === "invited") {
      user.status = "active";
      await user.save();
    }

    setAuthCookie(res, user._id.toString());
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

export default router;
