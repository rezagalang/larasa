import { NavLink, Outlet } from "react-router";
import { Button } from "@/components/ui/button";

const menu = [
  ["/admin", "Ringkasan"],
  ["/admin/products", "Produk"],
  ["/admin/categories", "Kategori"],
  ["/admin/orders", "Pesanan"],
];

export default function AdminLayout() {
  return (
    <div className="min-h-screen md:flex">
      <aside className="flex flex-wrap gap-1 border-b p-4 md:w-56 md:flex-col md:border-r md:border-b-0">
        <p className="w-full text-xl font-semibold tracking-widest text-primary">LARASA</p>
        {menu.map(([to, label]) => (
          <NavLink key={to} to={to} end>
            {({ isActive }) => (
              <Button asChild variant={isActive ? "secondary" : "ghost"} className="w-full justify-start">
                <span>{label}</span>
              </Button>
            )}
          </NavLink>
        ))}
        <Button asChild variant="outline">
          <NavLink to="/">Lihat toko</NavLink>
        </Button>
      </aside>
      <main className="min-w-0 flex-1 space-y-4 p-4 md:p-6">
        <Outlet />
      </main>
    </div>
  );
}