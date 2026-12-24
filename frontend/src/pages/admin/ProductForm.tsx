import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";
import type { AdminProduct, Variant } from "./types";

type Props = { product: AdminProduct | null; categories: Category[]; onSaved: () => void };

const emptyVariant: Variant = { size: "", color: "", stock: 0 };

export default function ProductForm({ product, categories, onSaved }: Props) {
  const [variants, setVariants] = useState<Variant[]>(product?.variants ?? [emptyVariant]);
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>) {
    setError("");
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal");
    } finally {
      setBusy(false);
    }
  }

  const setVariant = (index: number, patch: Partial<Variant>) =>
    setVariants(variants.map((v, i) => (i === index ? { ...v, ...patch } : v)));

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const body = {
          name: data.get("name"),
          description: data.get("description"),
          price: Number(data.get("price")),
          categoryId: data.get("categoryId"),
          imageUrl,
          variants: variants.map(({ size, color, stock }) => ({ size, color, stock })),
        };
        run(async () => {
          if (product) await api(`/products/${product.id}`, body, "PUT");
          else await api("/products", body, "POST");
          onSaved();
        });
      }}
    >
      <Label htmlFor="name">Nama</Label>
      <Input id="name" name="name" defaultValue={product?.name} required />
      <Label htmlFor="description">Deskripsi</Label>
      <Textarea id="description" name="description" defaultValue={product?.description} />
      <Label htmlFor="price">Harga</Label>
      <Input id="price" name="price" type="number" min={1} defaultValue={product?.price} required />
      <Label htmlFor="categoryId">Kategori</Label>
      <select
        id="categoryId"
        name="categoryId"
        defaultValue={product?.categoryId ?? ""}
        className="w-full rounded-md border bg-background p-2"
        required
      >
        <option value="" disabled>
          Pilih kategori
        </option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>

      <Label htmlFor="image">Gambar (maks. 2 MB)</Label>
      <Input
        id="image"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const form = new FormData();
          form.append("image", file);
          run(async () => setImageUrl((await api<{ url: string }>("/uploads", form, "POST")).url));
        }}
      />
      {imageUrl && <img src={imageUrl} alt="Pratinjau" className="h-32 rounded-md object-cover" />}

      <p className="font-medium">Varian (ukuran, warna, stok)</p>
      {variants.map((v, i) => (
        <div key={i} className="flex gap-2">
          <Input aria-label="Ukuran" placeholder="M" value={v.size} onChange={(e) => setVariant(i, { size: e.target.value })} required />
          <Input aria-label="Warna" placeholder="hitam" value={v.color} onChange={(e) => setVariant(i, { color: e.target.value })} required />
          <Input aria-label="Stok" type="number" min={0} value={v.stock} onChange={(e) => setVariant(i, { stock: Number(e.target.value) })} required />
          <Button
            type="button"
            variant="ghost"
            disabled={variants.length === 1}
            onClick={() => setVariants(variants.filter((_, x) => x !== i))}
          >
            ✕
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" onClick={() => setVariants([...variants, emptyVariant])}>
        + Varian
      </Button>

      {error && <p role="alert" className="text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? "Memproses..." : "Simpan"}
      </Button>
    </form>
  );
}