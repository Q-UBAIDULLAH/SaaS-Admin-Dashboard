import jwt from "jsonwebtoken";
import Membership from "../models/Membership.js";

// Org and role come from the DB, never from anything the client sends.
export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.token;
    if (!token) return res.status(401).json({ error: "Unauthenticated" });

    const { userId } = jwt.verify(token, process.env.JWT_SECRET);

    const membership = await Membership.findOne({ userId });
    if (!membership) return res.status(403).json({ error: "No organization" });

    req.user = { id: userId };
    req.orgId = membership.organizationId;
    req.role = membership.role;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}
