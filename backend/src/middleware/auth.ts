import type { RequestHandler } from "express";
import { verifyAccessToken } from "../lib/tokens.js";
import { prisma } from "../lib/prisma.js";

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

export const requireAdmin: RequestHandler = async (_req, res, next) => {
  const user = await prisma.user.findUnique({
    where: { id: res.locals.userId },
    select: { role: true },
  });
  if (user?.role !== "ADMIN") {
    res.status(403).json({ message: "Khusus admin" });
    return;
  }
  next();
};