export type Category = { id: string; name: string; slug: string };

export type Variant = { id: string; size: string; color: string; stock: number };

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  imageUrl: string | null;
  categoryId: string;
  category: Category;
  variants: Variant[];
};

export const rupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);