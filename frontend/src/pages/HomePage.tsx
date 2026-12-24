import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { rupiah, type Category, type Product } from "@/lib/types";

const select = "rounded-md border bg-background px-2 text-sm h-9";

export default function HomePage() {
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<{ items: Product[]; pages: number } | null>(null);
  const [error, setError] = useState("");
  const query = params.toString();
  const page = Number(params.get("page") ?? 1);

  useEffect(() => {
    api<Category[]>("/categories").then(setCategories).catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    let active = true;
    api<{ items: Product[]; pages: number }>(`/products?${query}`)
      .then((result) => {
        if (!active) return;
        setData(result);
        setError("");
      })
      .catch((e: Error) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [query]);

  const goTo = (next: number) => {
    const copy = new URLSearchParams(params);
    copy.set("page", String(next));
    setParams(copy);
  };

  return (
    <main className="space-y-6">
      <h1 className="text-3xl font-semibold">Koleksi Larasa</h1>

      <form
        key={`${query}-${categories.length}`}
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const next = new URLSearchParams();
          new FormData(e.currentTarget).forEach((value, key) => {
            if (value) next.set(key, String(value));
          });
          setParams(next);
        }}
      >
        <Input name="q" placeholder="Cari produk..." defaultValue={params.get("q") ?? ""} className="w-56" />
        <select name="category" defaultValue={params.get("category") ?? ""} className={select}>
          <option value="">Semua kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <select name="size" defaultValue={params.get("size") ?? ""} className={select}>
          <option value="">Semua ukuran</option>
          {["S", "M", "L", "XL"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <Input name="color" placeholder="Warna" defaultValue={params.get("color") ?? ""} className="w-32" />
        <select name="sort" defaultValue={params.get("sort") ?? "newest"} className={select}>
          <option value="newest">Terbaru</option>
          <option value="price_asc">Termurah</option>
          <option value="price_desc">Termahal</option>
        </select>
        <Button type="submit">Terapkan</Button>
      </form>

      {error && <p role="alert">{error}</p>}
      {data?.items.length === 0 && <p>Produk tidak ditemukan.</p>}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {data?.items.map((p) => (
          <Link key={p.id} to={`/products/${p.slug}`}>
            <Card className="h-full overflow-hidden pt-0">
              {p.imageUrl ? (
                <img src={p.imageUrl} alt={p.name} className="aspect-[3/4] w-full object-cover" />
              ) : (
                <div className="aspect-[3/4] bg-muted" />
              )}
              <CardContent>
                <p className="text-sm text-muted-foreground">{p.category.name}</p>
                <h2 className="font-medium">{p.name}</h2>
                <p className="font-semibold">{rupiah(p.price)}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="flex justify-center gap-2">
        <Button variant="outline" disabled={page <= 1} onClick={() => goTo(page - 1)}>Sebelumnya</Button>
        <Button variant="outline" disabled={page >= (data?.pages ?? 1)} onClick={() => goTo(page + 1)}>Berikutnya</Button>
      </div>
    </main>
  );
}