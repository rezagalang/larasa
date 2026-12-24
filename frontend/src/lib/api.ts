export type User = {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
};

let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;
let onSessionEnd = () => {};

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

export const setSessionEndHandler = (handler: () => void) => {
  onSessionEnd = handler;
};

// satu refresh dalam satu waktu, termasuk antar tab
export function refreshSession() {
  refreshing ??= navigator.locks
    .request("larasa-refresh", async () => {
      const res = await fetch("/api/auth/refresh", { method: "POST" });
      accessToken = res.ok ? (await res.json()).accessToken : null;
      return res.ok;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export async function api<T>(path: string, body?: object, method = "GET"): Promise<T> {
  const send = () => {
    const isForm = body instanceof FormData;
    const headers: Record<string, string> = {};
    if (body && !isForm) headers["Content-Type"] = "application/json";
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    return fetch(`/api${path}`, {
      method,
      headers,
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
  };

  let res = await send();

  // access token kedaluwarsa: refresh lalu ulangi sekali
  if (res.status === 401 && accessToken) {
    if (await refreshSession()) res = await send();
    else onSessionEnd();
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message ?? "Terjadi kesalahan, coba lagi nanti");
  return data as T;
}