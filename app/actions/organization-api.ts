"use server";

import { backendApi } from "@/src/lib/backend-api";

export type CreateOrganizationState = {
  status: "idle" | "success" | "invalid" | "failed";
  organizationId?: string;
};

function slugify(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 100);
}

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
  const slug = slugify(name) || "park";

  try {
    const response = await backendApi<unknown>("/organizations", {
      method: "POST",
      body: JSON.stringify({
        name: Object.fromEntries(requiredLocales.map((locale) => [locale, name])),
        slug,
        timezone: "UTC",
        defaultLocale: requiredLocales[0],
        requiredLocales,
        reviewRules: {},
      }),
    });
    const record = response !== null && typeof response === "object" ? response as Record<string, unknown> : {};
    const organization = record.organization !== null && typeof record.organization === "object"
      ? record.organization as Record<string, unknown>
      : record;
    const organizationId = typeof organization.id === "string" ? organization.id : undefined;
    return { status: "success", organizationId };
  } catch {
    return { status: "failed" };
  }
}