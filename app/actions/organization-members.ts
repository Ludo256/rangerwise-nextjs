"use server";

import { backendApi, BackendApiError } from "@/src/lib/backend-api";
import { membersPath } from "@/src/lib/organization-members";

export type MemberResult = "added" | "removed" | "invalid" | "expired" | "forbidden" | "notFound" | "failed";

function failure(error: unknown): MemberResult {
  if (error instanceof BackendApiError) {
    if (error.status === 401) return "expired";
    if (error.status === 403) return "forbidden";
    if (error.status === 404) return "notFound";
    if ([400, 409, 422].includes(error.status)) return "invalid";
  }
  return "failed";
}

export async function addOrganizationMember(organizationId: string, form: FormData): Promise<MemberResult> {
  const email = form.get("email");
  const roleId = form.get("roleId");
  if (typeof organizationId !== "string" || !organizationId ||
      typeof email !== "string" || !email.trim() || email.trim().length > 254 ||
      typeof roleId !== "string" || !roleId) return "invalid";

  try {
    const member = await backendApi<{ status: string }>(membersPath(organizationId), {
      method: "POST",
      body: JSON.stringify({ email: email.trim(), roleId }),
    });
    return member?.status === "ACTIVE" ? "added" : "failed";
  } catch (error) {
    return failure(error);
  }
}

export async function removeOrganizationMember(organizationId: string, membershipId: string): Promise<MemberResult> {
  if (typeof organizationId !== "string" || !organizationId ||
      typeof membershipId !== "string" || !membershipId) return "invalid";

  try {
    const member = await backendApi<{ status: string }>(`${membersPath(organizationId)}/${encodeURIComponent(membershipId)}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "INACTIVE" }),
    });
    return member?.status === "INACTIVE" ? "removed" : "failed";
  } catch (error) {
    return failure(error);
  }
}
