import { Link, Outlet } from "react-router";
import { useAuth } from "@/auth/useAuth";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";

export default function Layout() {
  const { user, logout } = useAuth();
  const count = useCart().reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 p-4">
          <Link to="/" className="mr-auto text-2xl font-semibold tracking-widest text-primary">
            LARASA
          </Link>
          <Button variant="ghost" asChild>
            <Link to="/cart">Keranjang ({count})</Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link to="/orders">Pesanan</Link>
          </Button>
          {user?.role === "ADMIN" && (
            <Button variant="ghost" asChild>
              <Link to="/admin">Admin</Link>
            </Button>
          )}
          <Button variant="outline" onClick={logout}>
            Keluar
          </Button>
        </nav>
      </header>
      <div className="mx-auto max-w-6xl p-4">
        <Outlet />
      </div>
    </div>
  );
}