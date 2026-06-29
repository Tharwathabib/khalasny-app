import Constants from "expo-constants";

import { storage } from "./storage";

const BASE_URL =
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
  "http://localhost:8000";

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: unknown,
  ) {
    super(`API error ${status}`);
  }
}

type OnUnauthorized = () => void;
let _onUnauthorized: OnUnauthorized | null = null;

export function setOnUnauthorized(fn: OnUnauthorized) {
  _onUnauthorized = fn;
}

async function request<T>(
  path: string,
  options: RequestInit & { token?: string; _retry?: boolean } = {},
): Promise<T> {
  const { token, _retry, ...rest } = options;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(rest.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...rest, headers });
  const data = await res.json().catch(() => null);

  if (res.status === 401 && !_retry && token) {
    const refresh = await storage.getRefreshToken();
    if (refresh) {
      try {
        const refreshRes = await fetch(`${BASE_URL}/api/auth/refresh/`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh }),
        });
        if (refreshRes.ok) {
          const { access } = (await refreshRes.json()) as { access: string };
          await storage.saveTokens(access, refresh);
          return request<T>(path, { ...options, token: access, _retry: true });
        }
      } catch {
        // refresh failed — fall through to logout
      }
    }
    _onUnauthorized?.();
    throw new ApiError(401, data);
  }

  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}

export const api = {
  get: <T>(path: string, token?: string) =>
    request<T>(path, { method: "GET", token }),
  post: <T>(path: string, body: unknown, token?: string) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body), token }),
  patch: <T>(path: string, body: unknown, token?: string) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(body), token }),
  delete: <T>(path: string, token?: string) =>
    request<T>(path, { method: "DELETE", token }),
};
