import { useAuth } from "../auth/useAuth";

export default function HomePage() {
  const { user, logout } = useAuth();

  return (
    <main>
      <h1>Larasa</h1>
      <p>
        Halo, {user?.name} ({user?.role})
      </p>
      <button onClick={logout}>Keluar</button>
    </main>
  );
}