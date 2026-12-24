import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { api } from "../lib/api";
import { clearCart, setQuantity, useCart } from "../lib/cart";
import { rupiah } from "../lib/types";

export default function CartPage() {
  const items = useCart();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <main>
      <Link to="/">← Toko</Link>
      <h1>Keranjang</h1>
      {items.length === 0 && <p>Keranjang masih kosong.</p>}
      <ul>
        {items.map((i) => (
          <li key={i.variantId} className="flex flex-wrap items-center gap-2 py-2">
            <span className="mr-auto">
              {i.name} ({i.size} / {i.color}), {rupiah(i.price)} × {i.quantity}
            </span>
            <button className="rounded border px-3" onClick={() => setQuantity(i.variantId, i.quantity - 1)}>−</button>
            <button className="rounded border px-3" onClick={() => setQuantity(i.variantId, i.quantity + 1)}>+</button>
            <button className="rounded border px-3" onClick={() => setQuantity(i.variantId, 0)}>Hapus</button>
          </li>
        ))}
      </ul>
      {items.length > 0 && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const address = new FormData(e.currentTarget).get("address");
            setError("");
            setBusy(true);
            try {
              await api(
                "/orders",
                { address, items: items.map(({ variantId, quantity }) => ({ variantId, quantity })) },
                "POST",
              );
              clearCart();
              navigate("/orders");
            } catch (err) {
              setError(err instanceof Error ? err.message : "Gagal");
            } finally {
              setBusy(false);
            }
          }}
        >
          <p>
            <strong>Total: {rupiah(total)}</strong>
          </p>
          <textarea name="address" placeholder="Alamat lengkap" minLength={10} className="block w-full rounded-md border p-2" required />
          <button className="mt-2 rounded-md bg-primary px-4 py-2 text-primary-foreground" disabled={busy}>
            Buat pesanan
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}