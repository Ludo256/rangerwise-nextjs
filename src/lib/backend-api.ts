import "server-only";
import { cookies } from "next/headers";

const tokenCookieName = "rangerwise-access-token";

export class BackendApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly payload: unknown,
  ) {
    super(message);
    this.name = "BackendApiError";
  }
}

function getApiBaseUrl() {
  const value = process.env.RANGERWISE_API_URL ?? "http://localhost:3010";
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

export async function backendApi<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = (await cookies()).get(tokenCookieName)?.value;
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });
  const payload = response.status === 204 ? undefined : await response.json().catch(() => undefined);

  if (!response.ok) {
    throw new BackendApiError("Backend API request failed", response.status, payload);
  }

  return payload as T;
}

export async function setAccessToken(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(tokenCookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearAccessToken() {
  (await cookies()).delete(tokenCookieName);
}