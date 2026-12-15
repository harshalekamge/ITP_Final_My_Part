// Models merged from ITP_Final_My_Part (cards, products, recycle centres),
// the yonika/test-branch recycling directory (upcycling projects, materials accepted)
// and new site features (contact messages, newsletter subscribers).
import mongoose from "mongoose";

const { Schema } = mongoose;

// Knowledge Hub / Awareness Hub articles (ITP "cards")
const cardSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    imageLink: { type: String, required: true, trim: true },
    shortDescription: { type: String, required: true, trim: true },
    longDescription: { type: String, required: true },
    category: { type: String, trim: true, default: "General" },
  },
  { timestamps: true }
);
export const Card = mongoose.models.Card || mongoose.model("Card", cardSchema);

// Eco products shop listing (ITP)
const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    description: { type: String, default: "" },
    imageUrl: { type: String, default: "" },
  },
  { timestamps: true }
);
export const Product = mongoose.models.Product || mongoose.model("Product", productSchema);

// Recycle centres: ITP model (district + coordinates) + yonika fields (materials accepted)
const recycleCenterSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true, index: true },
    address: { type: String, required: true, trim: true },
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
    phone: { type: String, trim: true, default: "" },
    accepted: { type: String, trim: true, default: "" },
    materialsAccepted: { type: [String], default: [] },
    status: { type: String, trim: true, default: "" },
    rating: { type: String, trim: true, default: "" },
    website: { type: String, trim: true, default: "" },
    plusCode: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);
export const RecycleCenter =
  mongoose.models.RecycleCenter ||
  mongoose.model("RecycleCenter", recycleCenterSchema, "recycle_centers");

// Upcycling ideas shared by the community (yonika / test-branch)
const upcyclingSchema = new Schema(
  {
    projectTitle: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    materialsUsed: { type: String, required: true },
    instructions: { type: String, required: true },
    image: { type: String, default: "" },
    author: { type: Schema.Types.ObjectId, ref: "user" },
  },
  { timestamps: true }
);
export const UpcyclingProject =
  mongoose.models.UpcyclingProject || mongoose.model("UpcyclingProject", upcyclingSchema);

// Contact Us form (the GreenCycle page posted to /api/contact, which did not exist yet)
const contactSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true },
    handled: { type: Boolean, default: false },
  },
  { timestamps: true }
);
export const ContactMessage =
  mongoose.models.ContactMessage || mongoose.model("ContactMessage", contactSchema);

// Footer newsletter (v4-0 / ITP footer)
const subscriberSchema = new Schema(
  { email: { type: String, required: true, unique: true, trim: true, lowercase: true } },
  { timestamps: true }
);
export const Subscriber =
  mongoose.models.Subscriber || mongoose.model("Subscriber", subscriberSchema);
