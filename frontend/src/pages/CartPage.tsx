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
          <li key={i.productId}>
            {i.name}, {rupiah(i.price)} × {i.quantity}{" "}
            <button onClick={() => setQuantity(i.productId, i.quantity - 1)}>−</button>{" "}
            <button onClick={() => setQuantity(i.productId, Math.min(i.quantity + 1, 99))}>+</button>{" "}
            <button onClick={() => setQuantity(i.productId, 0)}>Hapus</button>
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
                { address, items: items.map(({ productId, quantity }) => ({ productId, quantity })) },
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
          <textarea name="address" placeholder="Alamat lengkap" minLength={10} required />
          <button disabled={busy}>Buat pesanan</button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}