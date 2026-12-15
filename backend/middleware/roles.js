import jwt from "jsonwebtoken";
import userModel from "../models/userModel.js";

// Use after userAuth: only admins pass.
export const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Authentication required." });
  }
  if (req.user.role !== "admin") {
    return res.status(403).json({ success: false, message: "Admin access required." });
  }
  return next();
};

// Attaches req.user when a valid token is present, but never blocks the request.
export const optionalAuth = async (req, res, next) => {
  const { token } = req.cookies || {};
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await userModel.findById(decoded.id).select("-password");
    if (user && user.status !== "disabled") {
      req.user = user;
      req.userId = user._id;
    }
  } catch (e) {
    // ignore invalid tokens for public routes
  }
  return next();
};
