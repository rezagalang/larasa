import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

export const catalogRouter = Router();

const slugify = (text: string) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const name = z.string().trim().min(2).max(100).regex(/[a-zA-Z0-9]/);
const categorySchema = z.object({ name });

const variantSchema = z.object({
  size: z.string().trim().toUpperCase().min(1).max(10),
  color: z.string().trim().toLowerCase().min(1).max(30),
  stock: z.number().int().min(0).max(1_000_000),
});

const productSchema = z.object({
  name,
  description: z.string().trim().max(2000),
  price: z.number().int().positive().max(2_000_000_000),
  imageUrl: z.string().regex(/^(\/api\/uploads\/|https?:\/\/)/).nullable(),
  categoryId: z.uuid(),
  variants: z
    .array(variantSchema)
    .min(1)
    .max(50)
    .refine((v) => new Set(v.map((i) => `${i.size}|${i.color}`)).size === v.length, "Varian dobel"),
});

const querySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().max(100).optional(),
  size: z.string().trim().toUpperCase().max(10).optional(),
  color: z.string().trim().toLowerCase().max(30).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  sort: z.enum(["newest", "price_asc", "price_desc"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
});

const orderBy = {
  newest: { createdAt: "desc" },
  price_asc: { price: "asc" },
  price_desc: { price: "desc" },
} as const;

const include = { category: true, variants: true } as const;
const PER_PAGE = 12;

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

catalogRouter.get("/products", async (req, res) => {
  const query = querySchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ message: z.prettifyError(query.error) });
    return;
  }
  const { q, category, size, color, minPrice, maxPrice, sort, page } = query.data;
  const where: Prisma.ProductWhereInput = {
    ...(q && { name: { contains: q, mode: "insensitive" } }),
    ...(category && { category: { slug: category } }),
    ...((size || color) && {
      variants: { some: { stock: { gt: 0 }, ...(size && { size }), ...(color && { color }) } },
    }),
    price: { gte: minPrice, lte: maxPrice },
  };
  const [items, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      include,
      orderBy: [orderBy[sort], { id: "asc" }],
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    prisma.product.count({ where }),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / PER_PAGE) });
});

catalogRouter.get("/products/:slug", async (req, res) => {
  const product = await prisma.product.findUnique({
    where: { slug: String(req.params.slug) },
    include,
  });
  if (!product) {
    res.status(404).json({ message: "Produk tidak ditemukan" });
    return;
  }
  res.json(product);
});

catalogRouter.post("/products", requireAuth, requireAdmin, async (req, res) => {
  const input = productSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ message: z.prettifyError(input.error) });
    return;
  }
  const { variants, ...data } = input.data;
  const product = await prisma.product.create({
    data: { ...data, slug: slugify(data.name), variants: { create: variants } },
    include,
  });
  res.status(201).json(product);
});

catalogRouter.put("/products/:id", requireAuth, requireAdmin, async (req, res) => {
  const input = productSchema.safeParse(req.body);
  if (!input.success) {
    res.status(400).json({ message: z.prettifyError(input.error) });
    return;
  }
  const id = String(req.params.id);
  const { variants, ...data } = input.data;
  const product = await prisma.product.update({
    where: { id },
    data: {
      ...data,
      slug: slugify(data.name),
      variants: {
        // hapus varian yang tidak dikirim, sisanya update atau buat baru
        deleteMany: { NOT: { OR: variants.map(({ size, color }) => ({ size, color })) } },
        upsert: variants.map((v) => ({
          where: { productId_size_color: { productId: id, size: v.size, color: v.color } },
          create: v,
          update: { stock: v.stock },
        })),
      },
    },
    include,
  });
  res.json(product);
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