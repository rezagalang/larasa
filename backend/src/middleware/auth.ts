import type { RequestHandler } from "express";
import { verifyAccessToken } from "../lib/tokens.js";

export const requireAuth: RequestHandler = async (req, res, next) => {
  const [type, token] = req.headers.authorization?.split(" ") ?? [];
  if (type !== "Bearer" || !token) {
    res.status(401).json({ message: "Belum login" });
    return;
  }
  try {
    res.locals.userId = await verifyAccessToken(token);
  } catch {
    res.status(401).json({ message: "Token tidak valid atau kedaluwarsa" });
    return;
  }
  next();
};