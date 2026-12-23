import bcrypt from "bcryptjs";
import { Router, type CookieOptions, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import {
  REFRESH_TTL_MS,
  createAccessToken,
  createRefreshToken,
  hashToken,
} from "../lib/tokens.js";
import { requireAuth } from "../middleware/auth.js";

export const authRouter = Router();

const email = z.string().trim().toLowerCase().pipe(z.email());
const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email,
  password: z.string().min(8).max(72),
});
const loginSchema = z.object({ email, password: z.string().min(1).max(72) });

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/api/auth",
};

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });

const publicUser = { id: true, name: true, email: true, role: true } as const;

async function startSession(res: Response, userId: string) {
  const refreshToken = createRefreshToken();
  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });
  res.cookie("refreshToken", refreshToken, {
    ...cookieOptions,
    maxAge: REFRESH_TTL_MS,
  });
  return createAccessToken(userId);
}

authRouter.post("/register", limiter, async (req, res) => {
  const input = registerSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ message: z.prettifyError(input.error) });
    return;
  }
  const { password, ...data } = input.data;
  const user = await prisma.user.create({
    data: { ...data, passwordHash: await bcrypt.hash(password, 12) },
    select: publicUser,
  });
  const accessToken = await startSession(res, user.id);
  res.status(201).json({ user, accessToken });
});

authRouter.post("/login", limiter, async (req, res) => {
  const input = loginSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ message: z.prettifyError(input.error) });
    return;
  }
  const found = await prisma.user.findUnique({
    where: { email: input.data.email },
  });
  if (!found || !(await bcrypt.compare(input.data.password, found.passwordHash))) {
    res.status(401).json({ message: "Email atau password salah" });
    return;
  }
  const { id, name, email, role } = found;
  const accessToken = await startSession(res, id);
  res.json({ user: { id, name, email, role }, accessToken });
});

authRouter.post("/refresh", async (req, res) => {
  const token: string | undefined = req.cookies.refreshToken;
  const session = token
    ? await prisma.refreshToken.findUnique({
        where: { tokenHash: hashToken(token) },
      })
    : null;

  // cabut token lama; gagal jika sudah dicabut atau kedaluwarsa
  const revoked = session
    ? await prisma.refreshToken.updateMany({
        where: {
          id: session.id,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { revokedAt: new Date() },
      })
    : null;

  if (!session || revoked?.count !== 1) {
    res.clearCookie("refreshToken", cookieOptions);
    res.status(401).json({ message: "Sesi berakhir, silakan login lagi" });
    return;
  }
  res.json({ accessToken: await startSession(res, session.userId) });
});

authRouter.post("/logout", async (req, res) => {
  const token: string | undefined = req.cookies.refreshToken;
  if (token) {
    await prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  res.clearCookie("refreshToken", cookieOptions);
  res.status(204).end();
});

authRouter.get("/me", requireAuth, async (_req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: res.locals.userId },
    select: publicUser,
  });
  if (!user) {
    res.status(404).json({ message: "User tidak ditemukan" });
    return;
  }
  res.json({ user });
});