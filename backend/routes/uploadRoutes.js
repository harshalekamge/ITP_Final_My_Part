// File uploads (malith's file.controller): images and PDFs up to 5 MB, for logged-in users.
import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import userAuth from "../middleware/userAuth.js";

export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const allowed = { "image/jpeg": ".jpg", "image/png": ".png", "image/gif": ".gif", "image/webp": ".webp", "application/pdf": ".pdf" };
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    filename: (req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${allowed[file.mimetype]}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => (allowed[file.mimetype] ? cb(null, true) : cb(new Error("Only JPG, PNG, GIF, WEBP or PDF files are allowed."))),
});

const router = express.Router();
router.post("/", userAuth, (req, res) => {
  upload.single("file")(req, res, (err) => {
    if (err) return res.status(400).json({ success: false, message: err.message });
    if (!req.file) return res.status(400).json({ success: false, message: "No file uploaded." });
    return res.status(201).json({ success: true, file: req.file.filename, url: `/uploads/${req.file.filename}` });
  });
});
export default router;
