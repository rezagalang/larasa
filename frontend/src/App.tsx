import { useEffect, useState } from "react";

export default function App() {
  const [status, setStatus] = useState("memuat...");

  useEffect(() => {
    fetch("/api/health")
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data: { status: string }) => setStatus(data.status))
      .catch(() => setStatus("backend tidak terhubung"));
  }, []);

  return (
    <main>
      <h1>Larasa</h1>
      <p>Status API: {status}</p>
    </main>
  );
}