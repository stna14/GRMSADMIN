// lib/api.ts
// Central API client for talking to the FastAPI backend.
// - Reads base URL from NEXT_PUBLIC_API_URL
// - Reads the JWT from a cookie named "admin_token"
// - Adds Authorization: Bearer <token> to every authenticated request
// - Throws ApiError on non-2xx responses

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";
const TOKEN_COOKIE = "admin_token";
const MAX_AGE_SECONDS = 60 * 60 * 24; // 24h — matches backend JWT expiry

// ---------- Token helpers ----------

export function getToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${TOKEN_COOKIE}=`));
  return match ? decodeURIComponent(match.split("=")[1]) : null;
}

export function setToken(token: string): void {
  if (typeof document === "undefined") return;
  document.cookie = `${TOKEN_COOKIE}=${encodeURIComponent(
    token
  )}; path=/; max-age=${MAX_AGE_SECONDS}; SameSite=Lax`;
}

export function clearToken(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${TOKEN_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

// ---------- Types ----------

export interface ApiUser {
  id: string;
  email: string | null;
  phone: string | null;
  role: "ADMIN" | "EMPLOYER" | "EMPLOYEE";
  account_status: string;
  email_verified: boolean;
  phone_verified: boolean;
  last_login_at: string | null;
  created_at: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: ApiUser;
}

// ---------- Error ----------

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// ---------- Core request ----------

async function request<T>(
  path: string,
  options: RequestInit = {},
  auth = true
): Promise<T> {
  if (!API_URL) {
    throw new ApiError(0, "NEXT_PUBLIC_API_URL is not configured");
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  if (auth) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  let body: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = { detail: text };
    }
  }

  if (!res.ok) {
    const b = body as { detail?: string; message?: string } | null;
    const message =
      b?.detail || b?.message || `Request failed with status ${res.status}`;
    throw new ApiError(res.status, message);
  }

  return body as T;
}

// ---------- Convenience methods ----------

export const api = {
  get: <T>(path: string) => request<T>(path, { method: "GET" }),
  post: <T>(path: string, body?: unknown, auth = true) =>
    request<T>(
      path,
      { method: "POST", body: body ? JSON.stringify(body) : undefined },
      auth
    ),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
    }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};

// ---------- Auth helpers ----------

export async function login(
  email: string,
  password: string
): Promise<LoginResponse> {
  const data = await api.post<LoginResponse>(
    "/api/v1/auth/login",
    { email, password },
    false // no token needed for login
  );

  if (data.user.role !== "ADMIN") {
    throw new ApiError(403, "This account is not an admin.");
  }

  setToken(data.access_token);
  return data;
}

export function logout(): void {
  clearToken();
}