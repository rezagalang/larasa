import { Navigate, Route, Routes } from "react-router";
import { useAuth } from "./auth/useAuth";
import Layout from "./components/Layout";
import AuthPage from "./pages/AuthPage";
import CartPage from "./pages/CartPage";
import HomePage from "./pages/HomePage";
import OrdersPage from "./pages/OrdersPage";

import AdminLayout from "./pages/admin/AdminLayout";
import CategoriesPage from "./pages/admin/CategoriesPage";
import DashboardPage from "./pages/admin/DashboardPage";
import ProductsPage from "./pages/admin/ProductsPage";

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return <p>Memuat...</p>;

  return (
    <Routes>
      <Route element={user ? <Layout /> : <Navigate to="/login" replace />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/orders" element={<OrdersPage />} />
      </Route>
      <Route path="/login" element={<AuthPage key="login" mode="login" />} />
      <Route path="/register" element={<AuthPage key="register" mode="register" />} />
      <Route path="*" element={<Navigate to="/" replace />} />
      <Route path="/admin" element={user?.role === "ADMIN" ? <AdminLayout /> : <Navigate to="/" replace />}>
        <Route index element={<DashboardPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="orders" element={<OrdersPage />} />
      </Route>
    </Routes>
  );
}