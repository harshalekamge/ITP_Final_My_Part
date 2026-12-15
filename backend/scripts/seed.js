// Seeds the first admin account and, unless --admin-only is passed, sample content
// so every page has something to show on a fresh database.
// Sample records are clearly labelled; replace them with real data before going live.
import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDB from "../config/mongodb.js";
import userModel from "../models/userModel.js";
import { Card, Product, RecycleCenter, UpcyclingProject } from "../models/contentModels.js";

const adminOnly = process.argv.includes("--admin-only");

const cards = [
  {
    title: "Why single-use plastic is a problem",
    imageLink: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=800",
    shortDescription: "Most single-use plastic is used for minutes and lasts for centuries.",
    longDescription:
      "Bags, straws, bottles and wrappers are designed to be thrown away after one use. Because most plastics do not biodegrade, they break into smaller pieces called microplastics that end up in soil, rivers and the sea. Cutting down on single-use items is the fastest way to lower your plastic footprint.",
    category: "Awareness",
  },
  {
    title: "How to sort plastic for recycling",
    imageLink: "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800",
    shortDescription: "Rinse, dry and separate by the number in the recycling triangle.",
    longDescription:
      "Check the resin code (1 to 7) printed in the triangle on each item. Rinse food residue, let items dry, remove caps if your centre asks you to, and keep soft plastics such as bags separate from hard plastics. Use the Recycle Centres page to find a centre that accepts each type.",
    category: "Recycling",
  },
  {
    title: "Easy swaps for a lower-plastic week",
    imageLink: "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800",
    shortDescription: "Reusable bottles, cloth bags and lunch boxes add up quickly.",
    longDescription:
      "Carry a refillable bottle, keep a cloth bag in your backpack, say no to straws, and choose loose fruit and vegetables over pre-packed ones. Log these actions in the Eco Action Tracker to earn points and badges.",
    category: "Tips",
  },
];

const products = [
  { name: "Sample: Bamboo toothbrush", price: 450, description: "Biodegradable handle, replaceable head.", imageUrl: "https://images.unsplash.com/photo-1607613009820-a29f7bb81c04?w=600" },
  { name: "Sample: Reusable steel bottle", price: 2500, description: "750 ml, keeps drinks cold for 24 hours.", imageUrl: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600" },
  { name: "Sample: Cotton shopping bag", price: 600, description: "Washable tote that replaces hundreds of plastic bags.", imageUrl: "https://images.unsplash.com/photo-1597484661643-2f5fef640dd1?w=600" },
];

// Placeholder centres near each district's main town. Not real businesses.
const centers = [
  { name: "Sample Recycling Centre - Colombo", district: "Colombo", address: "Colombo 07 (sample address)", lat: 6.9061, lng: 79.8695, phone: "011 000 0000", accepted: "PET bottles, HDPE, paper", materialsAccepted: ["PET", "HDPE", "Paper"], status: "Open", rating: "4.5" },
  { name: "Sample Collection Point - Kandy", district: "Kandy", address: "Kandy town (sample address)", lat: 7.2906, lng: 80.6337, phone: "081 000 0000", accepted: "PET, PP, glass", materialsAccepted: ["PET", "PP", "Glass"], status: "Open", rating: "4.2" },
  { name: "Sample Eco Hub - Kurunegala", district: "Kurunegala", address: "Kurunegala town (sample address)", lat: 7.4863, lng: 80.3647, phone: "037 000 0000", accepted: "All hard plastics", materialsAccepted: ["PET", "HDPE", "PP", "PS"], status: "Open", rating: "4.0" },
  { name: "Sample Recycling Yard - Galle", district: "Galle", address: "Galle town (sample address)", lat: 6.0535, lng: 80.221, phone: "091 000 0000", accepted: "LDPE film, PET", materialsAccepted: ["LDPE", "PET"], status: "Closed on Sundays", rating: "3.9" },
];

const upcycling = [
  { projectTitle: "Bottle planters", description: "Turn 1.5 L bottles into hanging herb planters.", materialsUsed: "Plastic bottles, string, soil, seeds", instructions: "Cut a window in the side, poke drainage holes, thread string through the neck and hang." },
  { projectTitle: "Bag yarn (plarn)", description: "Cut shopping bags into strips and crochet a tote.", materialsUsed: "Plastic bags, scissors, crochet hook", instructions: "Flatten bags, cut into loops, link loops into one long strand, then crochet." },
];

const run = async () => {
  await connectDB();

  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  let admin = null;
  if (email && password) {
    admin = await userModel.findOne({ email });
    if (admin) {
      admin.role = "admin";
      admin.isAccountVerified = true;
      await admin.save();
      console.log("Admin already exists, role confirmed:", email);
    } else {
      admin = await userModel.create({
        name: process.env.ADMIN_NAME || "System Admin",
        email,
        password: await bcrypt.hash(password, 10),
        role: "admin",
        isAccountVerified: true,
      });
      console.log("Admin created:", email);
    }
  } else {
    console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set: no admin created.");
  }

  if (!adminOnly) {
    if (!(await Card.countDocuments())) await Card.insertMany(cards);
    if (!(await Product.countDocuments())) await Product.insertMany(products);
    if (!(await RecycleCenter.countDocuments())) await RecycleCenter.insertMany(centers);
    if (!(await UpcyclingProject.countDocuments()))
      await UpcyclingProject.insertMany(upcycling.map((u) => ({ ...u, author: admin?._id })));
    console.log("Sample content ready.");
  }
  await mongoose.disconnect();
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
