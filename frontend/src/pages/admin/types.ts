import type { Product } from "@/lib/types";

export type Variant = { size: string; color: string; stock: number };
export type AdminProduct = Product;
export type ProductPage = { items: Product[]; total: number; page: number; pages: number };