"use server";

import { backendApi, BackendApiError } from "@/src/lib/backend-api";

export type CreateOrganizationState =
  | { status: "idle" | "invalid" | "failed" }
  | { status: "success"; organizationId: string };

export async function createOrganization(
  _previous: CreateOrganizationState,
  formData: FormData,
): Promise<CreateOrganizationState> {
  const rawName = formData.get("name");
  if (typeof rawName !== "string") return { status: "invalid" };
  const name = rawName.trim();
  const requiredLocales = formData.getAll("languages");
  if (!name || !requiredLocales.length || !requiredLocales.every((locale) => locale === "en" || locale === "fr")) {
    return { status: "invalid" };
  }
  try {
    const organization = await backendApi<{ id: string }>("/organizations", {
      method: "POST",
      body: JSON.stringify({
        name: Object.fromEntries(requiredLocales.map((locale) => [locale, name])),
      }),
    });
    if (typeof organization?.id !== "string" || !organization.id) return { status: "failed" };
    return { status: "success", organizationId: organization.id };
  } catch (error) {
    if (error instanceof BackendApiError && error.status === 400) return { status: "invalid" };
    return { status: "failed" };
  }
}