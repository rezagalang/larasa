import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

export const catalogRouter = Router();

const slugify = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const name = z.string().trim().min(2).max(100).regex(/[a-zA-Z0-9]/);
const categorySchema = z.object({ name });
const productSchema = z.object({
  name,
  description: z.string().trim().max(2000),
  price: z.number().int().positive().max(2_000_000_000),
  stock: z.number().int().min(0).max(1_000_000),
  imageUrl: z.url({ protocol: /^https?$/ }).nullable(),
  categoryId: z.uuid(),
});

catalogRouter.get("/categories", async (_req, res) => {
  res.json(await prisma.category.findMany({ orderBy: { name: "asc" } }));
});

catalogRouter.post("/categories", requireAuth, requireAdmin, async (req, res) => {
  const input = categorySchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ message: z.prettifyError(input.error) });
    return;
  }
  const data = { ...input.data, slug: slugify(input.data.name) };
  res.status(201).json(await prisma.category.create({ data }));
});

catalogRouter.delete("/categories/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  if (await prisma.product.count({ where: { categoryId: id } })) {
    res.status(409).json({ message: "Kategori masih punya produk" });
    return;
  }
  await prisma.category.delete({ where: { id } });
  res.status(204).end();
});

catalogRouter.get("/products", async (_req, res) => {
  const products = await prisma.product.findMany({
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(products);
});

catalogRouter.post("/products", requireAuth, requireAdmin, async (req, res) => {
  const input = productSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ message: z.prettifyError(input.error) });
    return;
  }
  const data = { ...input.data, slug: slugify(input.data.name) };
  res.status(201).json(await prisma.product.create({ data }));
});

catalogRouter.put("/products/:id", requireAuth, requireAdmin, async (req, res) => {
  const input = productSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ message: z.prettifyError(input.error) });
    return;
  }
  const data = { ...input.data, slug: slugify(input.data.name) };
  const where = { id: String(req.params.id) };
  res.json(await prisma.product.update({ where, data }));
});

catalogRouter.delete("/products/:id", requireAuth, requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  if (await prisma.orderItem.count({ where: { productId: id } })) {
    res.status(409).json({ message: "Produk sudah pernah dipesan" });
    return;
  }
  await prisma.product.delete({ where: { id } });
  res.status(204).end();
});