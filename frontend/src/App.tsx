import { Navigate, Route, Routes } from "react-router";
import { useAuth } from "./auth/useAuth";
import AuthPage from "./pages/AuthPage";
import HomePage from "./pages/HomePage";
import AdminPage from "./pages/AdminPage";

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return <p>Memuat...</p>;

  return (
    <Routes>
      <Route path="/" element={user ? <HomePage /> : <Navigate to="/login" replace />} />
      <Route path="/login" element={<AuthPage key="login" mode="login" />} />
      <Route path="/register" element={<AuthPage key="register" mode="register" />} />
      <Route path="*" element={<Navigate to="/" replace />} />
      <Route
        path="/admin"
        element={user?.role === "ADMIN" ? <AdminPage /> : <Navigate to="/" replace />}
      />
    </Routes>
  );
}