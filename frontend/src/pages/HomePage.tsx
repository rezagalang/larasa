import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../auth/useAuth";
import { api } from "../lib/api";
import { rupiah, type Product } from "../lib/types";
import { addToCart } from "../lib/cart";

export default function HomePage() {
  const { user, logout } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Product[]>("/products")
      .then(setProducts)
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <main>
      <h1>Larasa</h1>
      <p>
        Halo, {user?.name} {user?.role === "ADMIN" && <Link to="/admin">Admin</Link>}{" "}
        <button onClick={logout}>Keluar</button>
      </p>
      <p>
        <Link to="/cart">Keranjang</Link> | <Link to="/orders">Pesanan</Link>
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="grid">
        {products.map((p) => (
          <article key={p.id}>
            {p.imageUrl && <img src={p.imageUrl} alt={p.name} />}
            <h3>{p.name}</h3>
            <p>{p.category.name}</p>
            <strong>{rupiah(p.price)}</strong>
            <p>{p.stock > 0 ? `Stok ${p.stock}` : "Habis"}</p>
            <button disabled={p.stock === 0} onClick={() => addToCart(p)}>
              + Keranjang
            </button>
          </article>
        ))}
      </div>
    </main>
  );
}