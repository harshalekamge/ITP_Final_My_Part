import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import path from "path";
import fs from "fs";
import "dotenv/config";

import connectDB from "./config/mongodb.js";

import authRouter from "./routes/authRoutes.js";
import userRouter from "./routes/userRoutes.js";
import dashboardRouter from "./routes/dashboardRoutes.js";
import footprintRouter from "./routes/footprintRoutes.js";
import {
  cardRouter,
  productRouter,
  recycleCenterRouter,
  upcyclingRouter,
  siteRouter,
} from "./routes/contentRoutes.js";
import forumRouter from "./routes/forumRoutes.js";
import uploadRouter, { UPLOAD_DIR } from "./routes/uploadRoutes.js";
import adminRouter from "./routes/adminRoutes.js";

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing. Copy backend/.env.example to backend/.env and fill it in.");
  process.exit(1);
}

const app = express();
const port = process.env.PORT || 4000;

connectDB().catch((err) => {
  console.error("MongoDB connection error:", err.message);
  process.exit(1);
});

app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: (process.env.FRONTEND_URL || "http://localhost:3000").split(","),
    credentials: true,
  })
);

// Brute-force protection on login/register/OTP routes (from ITP_Final_My_Part)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT || 100),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Try again later." },
});

app.get("/api/health", (req, res) => res.json({ success: true, message: "API Working fine" }));

app.use("/api/auth", authLimiter, authRouter);
app.use("/api/user", userRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/footprint", footprintRouter);
app.use("/api/cards", cardRouter);
app.use("/api/products", productRouter);
app.use("/api/recycle-centers", recycleCenterRouter);
app.use("/api/upcycling", upcyclingRouter);
app.use("/api/forum", forumRouter);
app.use("/api/uploads", uploadRouter);
app.use("/api/admin", adminRouter);
app.use("/api", siteRouter);
app.use("/uploads", express.static(UPLOAD_DIR));

// In production, serve the built React app from the same server.
const buildDir = path.resolve("../frontend/build");
if (process.env.NODE_ENV === "production" && fs.existsSync(buildDir)) {
  app.use(express.static(buildDir));
  app.get(/^(?!\/api|\/uploads).*/, (req, res) => res.sendFile(path.join(buildDir, "index.html")));
}

app.use("/api", (req, res) => res.status(404).json({ success: false, message: "Not found." }));

app.use((err, req, res, next) => {
  console.error("Unhandled Server Error:", err.stack);
  res.status(500).json({ success: false, message: "An unexpected internal server error occurred." });
});

app.listen(port, () => console.log(`Server started on PORT:${port}`));
