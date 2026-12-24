import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { Router } from "express";
import multer from "multer";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

export const uploadRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
});

// cek isi file, bukan hanya nama atau tipe kiriman browser
function detectExtension(file: Buffer) {
  if (file.subarray(0, 3).toString("hex") === "ffd8ff") return "jpg";
  if (file.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "png";
  if (file.toString("latin1", 0, 4) === "RIFF" && file.toString("latin1", 8, 12) === "WEBP") return "webp";
  return null;
}

uploadRouter.post("/uploads", requireAuth, requireAdmin, upload.single("image"), async (req, res) => {
  const extension = req.file && detectExtension(req.file.buffer);
  if (!req.file || !extension) {
    res.status(400).json({ message: "File harus JPG, PNG, atau WEBP" });
    return;
  }
  const filename = `${randomUUID()}.${extension}`;
  await mkdir("uploads", { recursive: true });
  await writeFile(`uploads/${filename}`, req.file.buffer);
  res.status(201).json({ url: `/api/uploads/${filename}` });
});