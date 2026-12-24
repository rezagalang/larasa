import { useEffect, useState } from "react";
import { useAuth } from "../auth/useAuth";
import { api } from "../lib/api";
import { rupiah } from "../lib/types";

type Order = {
  id: string;
  address: string;
  total: number;
  status: "PENDING" | "PAID" | "SHIPPED" | "COMPLETED" | "CANCELLED";
  createdAt: string;
  user: { name: string; email: string };
  items: { id: string; name: string; size: string | null; color: string | null; price: number; quantity: number }[];
};

const actions: Record<Order["status"], Order["status"][]> = {
  PENDING: ["PAID", "CANCELLED"],
  PAID: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export default function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Order[]>("/orders")
      .then(setOrders)
      .catch((err: Error) => setError(err.message));
  }, []);

  async function changeStatus(id: string, status: Order["status"]) {
    setError("");
    try {
      await api(`/orders/${id}/status`, { status }, "PATCH");
      setOrders(await api<Order[]>("/orders"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal");
    }
  }

  return (
    <main>
      <h1>Pesanan</h1>
      {error && <p role="alert">{error}</p>}
      {orders.map((o) => (
        <article key={o.id}>
          <h3>
            {new Date(o.createdAt).toLocaleString("id-ID")}: {o.status}
          </h3>
          {user?.role === "ADMIN" && (
            <p>
              {o.user.name} ({o.user.email})
            </p>
          )}
          <ul>
            {o.items.map((i) => (
              <li key={i.id}>
                {i.name} {i.size && `(${i.size} / ${i.color})`} × {i.quantity} ({rupiah(i.price)})
              </li>
            ))}
          </ul>
          <p>
            Total {rupiah(o.total)}, kirim ke: {o.address}
          </p>
          {user?.role === "ADMIN" &&
            actions[o.status].map((status) => (
              <button key={status} className="mr-2 rounded-md border px-3 py-1" onClick={() => changeStatus(o.id, status)}>
                {status}
              </button>
            ))}
        </article>
      ))}
    </main>
  );
}