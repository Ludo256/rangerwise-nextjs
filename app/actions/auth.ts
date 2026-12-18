"use server";

import { backendApi, BackendApiError, clearAccessToken, setAccessToken } from "@/src/lib/backend-api";

export type AuthActionState = {
  status: "idle" | "success" | "invalid" | "failed";
};

type AuthResponse = {
  accessToken?: string;
  access_token?: string;
  token?: string;
  tokens?: { accessToken?: string; access_token?: string };
};

export type CurrentUser = {
  id: string;
  email: string;
  name?: string;
};

export async function authenticate(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const mode = formData.get("mode");
  const email = formData.get("email");
  const password = formData.get("password");
  if (
    (mode !== "login" && mode !== "signup") ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return { status: "invalid" };
  }

  try {
    const response = await backendApi<AuthResponse>(`/auth/${mode === "signup" ? "sign-up" : "sign-in"}`, {
      method: "POST",
      body: JSON.stringify({ email: email.trim(), password }),
    });
    const token = response.accessToken ?? response.access_token ?? response.token ??
      response.tokens?.accessToken ?? response.tokens?.access_token;
    if (!token) return { status: "failed" };
    await setAccessToken(token);
    return { status: "success" };
  } catch (error) {
    if (error instanceof BackendApiError && [400, 401, 409, 422].includes(error.status)) {
      return { status: "invalid" };
    }
    return { status: "failed" };
  }
}

export async function signOut() {
  await clearAccessToken();
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  try {
    const response = await backendApi<CurrentUser | { user: CurrentUser }>("/auth/me");
    const user = "user" in response ? response.user : response;
    return typeof user.id === "string" && typeof user.email === "string" ? user : null;
  } catch (error) {
    if (error instanceof BackendApiError && error.status === 401) return null;
    throw error;
  }
}