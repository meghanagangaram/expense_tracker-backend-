import path from "path";
import multer from "multer";
import { env } from "../config/env.js";

const storage = multer.memoryStorage();
const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);

export const uploadReceipt = multer({
  storage,
  limits: {
    fileSize: env.maxFileSizeMb * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (allowedMimeTypes.has(file.mimetype) || [".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"].includes(ext)) {
      cb(null, true);
      return;
    }
    cb(new Error("Only receipt images are allowed. Use JPG, PNG, WebP, HEIC, or HEIF."));
  }
});
