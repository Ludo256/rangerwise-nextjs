import "server-only";
import { cookies } from "next/headers";

const tokenCookieName = "rangerwise-access-token";
const refreshCookieName = "rangerwise-refresh-token";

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

  const response = await fetch(`${getApiBaseUrl()}/v1${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => undefined);
    throw new BackendApiError("Backend API request failed", response.status, payload);
  }

  return (response.status === 204 ? undefined : await response.json()) as T;
}

export async function setSessionTokens(accessToken: string, refreshToken: string, expiresIn: number) {
  const cookieStore = await cookies();
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
  };
  cookieStore.set(tokenCookieName, accessToken, { ...options, maxAge: expiresIn });
  cookieStore.set(refreshCookieName, refreshToken, { ...options, maxAge: 60 * 60 * 24 * 7 });
}

export async function getRefreshToken() {
  return (await cookies()).get(refreshCookieName)?.value;
}

export async function clearSessionTokens() {
  const cookieStore = await cookies();
  cookieStore.delete(tokenCookieName);
  cookieStore.delete(refreshCookieName);
}