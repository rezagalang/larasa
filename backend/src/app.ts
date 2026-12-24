import cookieParser from "cookie-parser";
import express, { type ErrorRequestHandler } from "express";
import { prisma } from "./lib/prisma.js";
import { authRouter } from "./routes/auth.js";
import { catalogRouter } from "./routes/catalog.js";
import { orderRouter } from "./routes/orders.js";
import { uploadRouter } from "./routes/upload.js";

export const app = express();

app.use(express.json());
app.use(cookieParser());

app.get("/api/health", async (_req, res) => {
  const users = await prisma.user.count();
  res.json({ status: "ok", brand: "Larasa", users });
});

app.use("/api/auth", authRouter);
app.use("/api", catalogRouter);
app.use("/api", orderRouter);
app.use("/api/uploads", express.static("uploads"));
app.use("/api", uploadRouter);

const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err.name === "MulterError") {
    res.status(400).json({ message: "Upload gagal, maksimal 1 file 2 MB" });
    return;
  }
  if (err.code === "P2002") {
    res.status(409).json({ message: "Data sudah ada" });
    return;
  }
  if (err.code === "P2025") {
    res.status(404).json({ message: "Data tidak ditemukan" });
    return;
  }
  const status = err.status ?? 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? "Server error" : "Request tidak valid" });
};

app.use(errorHandler);