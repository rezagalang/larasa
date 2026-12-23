import { useState } from "react";
import { Link, Navigate } from "react-router";
import { useAuth } from "../auth/useAuth";

export default function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { user, login, register } = useAuth();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isRegister = mode === "register";

  if (user) return <Navigate to="/" replace />;

  return (
    <main>
      <h1>{isRegister ? "Daftar Larasa" : "Masuk Larasa"}</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const name = String(form.get("name"));
          const email = String(form.get("email"));
          const password = String(form.get("password"));
          setError("");
          setBusy(true);
          try {
            if (isRegister) await register(name, email, password);
            else await login(email, password);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Gagal");
          } finally {
            setBusy(false);
          }
        }}
      >
        {isRegister && <input name="name" placeholder="Nama" minLength={2} required />}
        <input name="email" type="email" placeholder="Email" required />
        <input
          name="password"
          type="password"
          placeholder="Password"
          minLength={isRegister ? 8 : 1}
          required
        />
        <button disabled={busy}>{busy ? "Memproses..." : isRegister ? "Daftar" : "Masuk"}</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <Link to={isRegister ? "/login" : "/register"}>
        {isRegister ? "Sudah punya akun? Masuk" : "Belum punya akun? Daftar"}
      </Link>
    </main>
  );
}