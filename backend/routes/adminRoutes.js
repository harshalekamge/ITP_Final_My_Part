// Admin panel API (ITP had an admin login and a placeholder panel; this fills it in).
import express from "express";
import mongoose from "mongoose";
import userAuth from "../middleware/userAuth.js";
import { requireAdmin } from "../middleware/roles.js";
import userModel from "../models/userModel.js";
import { Card, Product, RecycleCenter, UpcyclingProject, ContactMessage, Subscriber } from "../models/contentModels.js";
import { Post, Question } from "../models/forumModels.js";

const router = express.Router();
router.use(userAuth, requireAdmin);

router.get("/stats", async (req, res) => {
  const [users, admins, cards, products, centers, upcycling, posts, questions, messages, subscribers, flaggedPosts] =
    await Promise.all([
      userModel.countDocuments(), userModel.countDocuments({ role: "admin" }), Card.countDocuments(),
      Product.countDocuments(), RecycleCenter.countDocuments(), UpcyclingProject.countDocuments(),
      Post.countDocuments(), Question.countDocuments(), ContactMessage.countDocuments({ handled: false }),
      Subscriber.countDocuments(), Post.countDocuments({ "flaggedBy.0": { $exists: true } }),
    ]);
  res.json({ success: true, stats: { users, admins, cards, products, centers, upcycling, posts, questions, messages, subscribers, flaggedPosts } });
});

router.get("/users", async (req, res) => {
  const users = await userModel.find().select("name email role status isAccountVerified createdAt").sort({ createdAt: -1 });
  res.json({ success: true, users });
});
router.put("/users/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid id." });
  if (String(req.params.id) === String(req.user._id)) return res.status(400).json({ success: false, message: "You can't change your own role or status." });
  const update = {};
  if (["user", "admin"].includes(req.body.role)) update.role = req.body.role;
  if (["active", "disabled"].includes(req.body.status)) update.status = req.body.status;
  const user = await userModel.findByIdAndUpdate(req.params.id, update, { new: true }).select("name email role status isAccountVerified");
  if (!user) return res.status(404).json({ success: false, message: "User not found." });
  res.json({ success: true, user });
});

router.get("/messages", async (req, res) => {
  res.json({ success: true, messages: await ContactMessage.find().sort({ createdAt: -1 }) });
});
router.put("/messages/:id", async (req, res) => {
  const m = await ContactMessage.findByIdAndUpdate(req.params.id, { handled: Boolean(req.body.handled) }, { new: true });
  if (!m) return res.status(404).json({ success: false, message: "Message not found." });
  res.json({ success: true, message: m });
});
router.get("/subscribers", async (req, res) => {
  res.json({ success: true, subscribers: await Subscriber.find().sort({ createdAt: -1 }) });
});
router.get("/flagged-posts", async (req, res) => {
  const posts = await Post.find({ "flaggedBy.0": { $exists: true } }).populate("author", "name").sort({ updatedAt: -1 });
  res.json({ success: true, posts: posts.map((p) => ({ _id: p._id, content: p.content, author: p.author?.name, flags: p.flaggedBy.length, createdAt: p.createdAt })) });
});

router.put("/flagged-posts/:id/clear", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid id." });
  const post = await Post.findByIdAndUpdate(req.params.id, { flaggedBy: [] }, { new: true });
  if (!post) return res.status(404).json({ success: false, message: "Post not found." });
  res.json({ success: true, message: "Flags cleared." });
});

export default router;
