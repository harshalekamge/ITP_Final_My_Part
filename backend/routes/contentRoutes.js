import express from "express";
import mongoose from "mongoose";
import userAuth from "../middleware/userAuth.js";
import { requireAdmin, optionalAuth } from "../middleware/roles.js";
import { crudController, escapeRegex } from "../utils/crud.js";
import {
  Card,
  Product,
  RecycleCenter,
  UpcyclingProject,
  ContactMessage,
  Subscriber,
} from "../models/contentModels.js";

const admin = [userAuth, requireAdmin];

// ---------- Knowledge Hub (ITP cards) ----------
export const cardRouter = express.Router();
const cards = crudController(
  Card,
  ["title", "imageLink", "shortDescription", "longDescription", "category"],
  "Article",
  { list: "Cards", one: "card" }
);
cardRouter.get("/", cards.list);
cardRouter.get("/:id", cards.get);
cardRouter.post("/", admin, cards.create);
cardRouter.put("/:id", admin, cards.update);
cardRouter.delete("/:id", admin, cards.remove);

// ---------- Eco products (ITP) ----------
export const productRouter = express.Router();
const products = crudController(Product, ["name", "price", "description", "imageUrl"], "Product", {
  list: "products",
  one: "product",
});
productRouter.get("/", products.list);
productRouter.get("/:id", products.get);
productRouter.post("/", admin, products.create);
productRouter.put("/:id", admin, products.update);
productRouter.delete("/:id", admin, products.remove);

// ---------- Recycle centres (ITP district filter + yonika search) ----------
export const recycleCenterRouter = express.Router();
const centerFields = [
  "name", "district", "address", "lat", "lng", "phone", "accepted",
  "materialsAccepted", "status", "rating", "website", "plusCode",
];
const centers = crudController(RecycleCenter, centerFields, "Recycle centre", { list: "centers", one: "center" });
const normaliseMaterials = (req, res, next) => {
  if (typeof req.body.materialsAccepted === "string") {
    req.body.materialsAccepted = req.body.materialsAccepted
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean);
  }
  next();
};
recycleCenterRouter.get("/", async (req, res) => {
  try {
    const filter = {};
    if (req.query.district && req.query.district !== "All Districts") {
      filter.district = new RegExp(`^${escapeRegex(req.query.district)}$`, "i");
    }
    if (req.query.q) {
      const rx = new RegExp(escapeRegex(req.query.q), "i");
      filter.$or = [{ name: rx }, { address: rx }, { district: rx }, { accepted: rx }, { materialsAccepted: rx }];
    }
    if (req.query.material) {
      const rx = new RegExp(escapeRegex(req.query.material), "i");
      filter.$and = [{ $or: [{ accepted: rx }, { materialsAccepted: rx }] }];
    }
    const list = await RecycleCenter.find(filter).sort({ district: 1, name: 1 });
    return res.json({ success: true, centers: list, items: list });
  } catch (e) {
    return res.status(500).json({ success: false, message: "Failed to load recycle centres." });
  }
});
recycleCenterRouter.get("/districts", async (req, res) => {
  const districts = await RecycleCenter.distinct("district");
  return res.json({ success: true, districts: districts.sort() });
});
recycleCenterRouter.get("/:id", centers.get);
recycleCenterRouter.post("/", admin, normaliseMaterials, centers.create);
recycleCenterRouter.put("/:id", admin, normaliseMaterials, centers.update);
recycleCenterRouter.delete("/:id", admin, centers.remove);

// ---------- Upcycling ideas (yonika / test-branch) ----------
export const upcyclingRouter = express.Router();
const upFields = ["projectTitle", "description", "materialsUsed", "instructions", "image"];
const canEdit = (user, project) =>
  user && (user.role === "admin" || String(project.author) === String(user._id));

upcyclingRouter.get("/", optionalAuth, async (req, res) => {
  const filter = {};
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), "i");
    filter.$or = [{ projectTitle: rx }, { description: rx }, { materialsUsed: rx }];
  }
  const projects = await UpcyclingProject.find(filter)
    .sort({ createdAt: -1 })
    .populate("author", "name");
  return res.json({
    success: true,
    upcyclingProjects: projects.map((p) => ({
      ...p.toObject(),
      canEdit: canEdit(req.user, { author: p.author?._id }),
    })),
  });
});
upcyclingRouter.post("/", userAuth, async (req, res) => {
  const data = upFields.reduce((a, f) => ({ ...a, [f]: req.body[f] }), {});
  if (!data.projectTitle || !data.description || !data.materialsUsed || !data.instructions) {
    return res.status(400).json({ success: false, message: "All fields are required." });
  }
  const project = await UpcyclingProject.create({ ...data, author: req.user._id });
  return res.status(201).json({ success: true, project });
});
upcyclingRouter.put("/:id", userAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid id." });
  const project = await UpcyclingProject.findById(req.params.id);
  if (!project) return res.status(404).json({ success: false, message: "Project not found." });
  if (!canEdit(req.user, project)) return res.status(403).json({ success: false, message: "You can only edit your own projects." });
  upFields.forEach((f) => {
    if (req.body[f] !== undefined) project[f] = req.body[f];
  });
  await project.save();
  return res.json({ success: true, project });
});
upcyclingRouter.delete("/:id", userAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid id." });
  const project = await UpcyclingProject.findById(req.params.id);
  if (!project) return res.status(404).json({ success: false, message: "Project not found." });
  if (!canEdit(req.user, project)) return res.status(403).json({ success: false, message: "You can only delete your own projects." });
  await project.deleteOne();
  return res.json({ success: true, message: "Project deleted." });
});

// ---------- Contact Us + newsletter ----------
export const siteRouter = express.Router();
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || ""));
siteRouter.post("/contact", async (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !subject || !message) {
    return res.status(400).json({ success: false, message: "Please fill in all fields." });
  }
  if (!emailOk(email)) return res.status(400).json({ success: false, message: "Please enter a valid email." });
  await ContactMessage.create({ name, email, subject, message });
  return res.status(201).json({ success: true, message: "Thanks! Your message has been received." });
});
siteRouter.post("/newsletter", async (req, res) => {
  const { email } = req.body;
  if (!emailOk(email)) return res.status(400).json({ success: false, message: "Please enter a valid email." });
  await Subscriber.updateOne({ email: email.toLowerCase() }, { $setOnInsert: { email } }, { upsert: true });
  return res.json({ success: true, message: "You're subscribed." });
});
