import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { rupiah } from "@/lib/types";
import type { ProductPage } from "./types";

export default function DashboardPage() {
  const [stats, setStats] = useState<[string, string | number][]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api<ProductPage>("/products"),
      api<{ status: string; total: number }[]>("/orders"),
    ])
      .then(([products, orders]) => {
        const paid = orders.filter((o) => !["PENDING", "CANCELLED"].includes(o.status));
        setStats([
          ["Produk", products.total],
          ["Pesanan", orders.length],
          ["Menunggu bayar", orders.filter((o) => o.status === "PENDING").length],
          ["Pendapatan", rupiah(paid.reduce((sum, o) => sum + o.total, 0))],
        ]);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <>
      <h1 className="text-2xl font-semibold">Ringkasan</h1>
      {error && <p role="alert">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <Card key={label}>
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">{label}</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">{value}</CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}