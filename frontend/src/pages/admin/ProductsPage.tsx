import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { addToCart } from "@/lib/cart";
import { rupiah, type Product } from "@/lib/types";

export default function ProductPage() {
  const { slug } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [variantId, setVariantId] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api<Product>(`/products/${slug}`).then(setProduct).catch((e: Error) => setMessage(e.message));
  }, [slug]);

  if (!product) return <p>{message || "Memuat..."}</p>;
  const variant = product.variants.find((v) => v.id === variantId);

  return (
    <main className="grid gap-6 md:grid-cols-2">
      {product.imageUrl ? (
        <img src={product.imageUrl} alt={product.name} className="w-full rounded-lg object-cover" />
      ) : (
        <div className="aspect-[3/4] rounded-lg bg-muted" />
      )}
      <div className="space-y-4">
        <Link to="/" className="text-sm underline">← Kembali</Link>
        <h1 className="text-3xl font-semibold">{product.name}</h1>
        <p className="text-2xl text-primary">{rupiah(product.price)}</p>
        <p>{product.description}</p>
        <p className="font-medium">Pilih ukuran dan warna</p>
        <div className="flex flex-wrap gap-2">
          {product.variants.map((v) => (
            <Button
              key={v.id}
              variant={v.id === variantId ? "default" : "outline"}
              disabled={v.stock === 0}
              onClick={() => {
                setVariantId(v.id);
                setMessage("");
              }}
            >
              {v.size} / {v.color}
            </Button>
          ))}
        </div>
        {variant && <p className="text-sm">Stok: {variant.stock}</p>}
        <Button
          className="w-full"
          disabled={!variant || variant.stock === 0}
          onClick={() => {
            if (!variant) return;
            addToCart(product, variant);
            setMessage("Ditambahkan ke keranjang");
          }}
        >
          Tambah ke keranjang
        </Button>
        {message && <p role="status">{message}</p>}
      </div>
    </main>
  );
}