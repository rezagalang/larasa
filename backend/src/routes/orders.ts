import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

export const orderRouter = Router();

class OrderError extends Error {}

const orderSchema = z.object({
  address: z.string().trim().min(10).max(500),
    items: z
    .array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(99) }))
    .min(1)
    .max(50)
    .refine((items) => new Set(items.map((i) => i.variantId)).size === items.length, "Produk dobel"),
});

const statusSchema = z.object({
  status: z.enum(["PAID", "SHIPPED", "COMPLETED", "CANCELLED"]),
});

const nextStatus: Record<string, string[]> = {
  PENDING: ["PAID", "CANCELLED"],
  PAID: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["COMPLETED"],
};

orderRouter.post("/orders", requireAuth, async (req, res) => {
  const input = orderSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ message: z.prettifyError(input.error) });
    return;
  }
  // urutan tetap supaya dua transaksi tidak saling mengunci
  const items = input.data.items.sort((a, b) => a.variantId.localeCompare(b.variantId));

  try {
    const order = await prisma.$transaction(async (tx) => {
      const rows = [];
      let total = 0;
      for (const { variantId, quantity } of items) {
        const { count } = await tx.productVariant.updateMany({
            where: { id: variantId, stock: { gte: quantity } },
            data: { stock: { decrement: quantity } },
        });
        if (count !== 1) throw new OrderError("Stok tidak cukup atau varian sudah tidak ada");
        const { size, color, product } = await tx.productVariant.findUniqueOrThrow({
            where: { id: variantId },
            include: { product: true },
        });
        const { id: productId, name, price } = product;
        rows.push({ productId, variantId, name, size, color, price, quantity });
        total += price * quantity;
        }
      if (total > 2_000_000_000) throw new OrderError("Total pesanan terlalu besar");
      return tx.order.create({
        data: {
          userId: res.locals.userId,
          address: input.data.address,
          total,
          items: { create: rows },
        },
      });
    });
    res.status(201).json(order);
  } catch (err) {
    if (!(err instanceof OrderError)) throw err;
    res.status(409).json({ message: err.message });
  }
});

orderRouter.get("/orders", requireAuth, async (_req, res) => {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: res.locals.userId } });
  const orders = await prisma.order.findMany({
    where: user.role === "ADMIN" ? {} : { userId: user.id },
    include: { items: true, user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(orders);
});

orderRouter.patch("/orders/:id/status", requireAuth, requireAdmin, async (req, res) => {
  const input = statusSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ message: z.prettifyError(input.error) });
    return;
  }
  const id = String(req.params.id);
  const { status } = input.data;

  const changed = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
    if (!order || !nextStatus[order.status]?.includes(status)) return false;
    const { count } = await tx.order.updateMany({
      where: { id, status: order.status },
      data: { status },
    });
    if (count !== 1) return false;
    if (status === "CANCELLED") {
      for (const item of order.items) {
        if (!item.variantId) continue;
        await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { increment: item.quantity } },
        });
        }
    }
    return true;
  });

  if (!changed) {
    res.status(409).json({ message: "Status tidak bisa diubah" });
    return;
  }
  res.status(204).end();
});