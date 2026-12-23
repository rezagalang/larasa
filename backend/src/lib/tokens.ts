import { createHash, randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";

const value = process.env.JWT_ACCESS_SECRET;
if (!value) throw new Error("JWT_ACCESS_SECRET belum diisi");
const secret = new TextEncoder().encode(value);

export const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const createAccessToken = (userId: string) =>
  new SignJWT()
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret);

export async function verifyAccessToken(token: string) {
  const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
  return payload.sub as string;
}

export const createRefreshToken = () => randomBytes(32).toString("hex");

export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");