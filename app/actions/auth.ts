"use server";

import { getCurrentProfile } from "@/src/lib/account";
import { backendApi, BackendApiError, clearSessionTokens, getRefreshToken, setSessionTokens } from "@/src/lib/backend-api";

export type AuthActionState = {
  status: "idle" | "success" | "invalid" | "failed";
};

type AuthResponse = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};

export type CurrentUser = {
  id: string;
  displayName: string;
};

export async function authenticate(
  _previous: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const mode = formData.get("mode");
  const email = formData.get("email");
  const password = formData.get("password");
  const name = formData.get("name");
  const normalizedName = typeof name === "string" ? name.trim() : "";
  if (
    (mode !== "login" && mode !== "signup") ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    (mode === "signup" &&
      (normalizedName.length === 0 || normalizedName.length > 100))
  ) {
    return { status: "invalid" };
  }

  try {
    const response = await backendApi<AuthResponse>(`/auth/${mode === "signup" ? "sign-up" : "token"}`, {
      method: "POST",
      body: JSON.stringify({
        ...(mode === "signup" ? { displayName: normalizedName } : {}),
        email: email.trim(),
        password,
      }),
    });
    if (typeof response?.accessToken !== "string" || !response.accessToken ||
        typeof response.refreshToken !== "string" || !response.refreshToken ||
        !Number.isSafeInteger(response.expiresIn) || response.expiresIn <= 0) {
      return { status: "failed" };
    }
    await setSessionTokens(response.accessToken, response.refreshToken, response.expiresIn);
    return { status: "success" };
  } catch (error) {
    if (error instanceof BackendApiError && [400, 401, 409, 422].includes(error.status)) {
      return { status: "invalid" };
    }
    return { status: "failed" };
  }
}

export async function signOut() {
  const refreshToken = await getRefreshToken();
  if (refreshToken) {
    await backendApi<void>("/auth/sign-out", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
  }
  await clearSessionTokens();
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const profile = await getCurrentProfile();
  return profile && { id: profile.id, displayName: profile.displayName };
}