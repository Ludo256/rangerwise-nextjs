"use server";

import { backendApi, BackendApiError } from "@/src/lib/backend-api";
import { isInvitationId, type Invitation } from "@/src/lib/invitations";
import { membersPath } from "@/src/lib/organization-members";

type MemberFailure = "invalid" | "expired" | "forbidden" | "notFound" | "failed";
export type MemberResult = { invitationId: string } | "removed" | MemberFailure;

function failure(error: unknown): MemberFailure {
  if (error instanceof BackendApiError) {
    if (error.status === 401) return "expired";
    if (error.status === 403) return "forbidden";
    if (error.status === 404) return "notFound";
    if ([400, 409, 422].includes(error.status)) return "invalid";
  }
  return "failed";
}

export async function inviteOrganizationMember(organizationId: string, form: FormData): Promise<MemberResult> {
  const email = form.get("email");
  const roleId = form.get("roleId");
  if (typeof organizationId !== "string" || !organizationId ||
      typeof email !== "string" || !email.trim() || email.trim().length > 254 ||
      typeof roleId !== "string" || !roleId) return "invalid";

  try {
    const invitation = await backendApi<Invitation>(membersPath(organizationId), {
      method: "POST",
      body: JSON.stringify({ email: email.trim(), roleId }),
    });
    if (invitation?.status === "PENDING" && isInvitationId(invitation.id)) {
      return { invitationId: invitation.id };
    }
    console.error("Unexpected response when creating an organization invitation");
    return "failed";
  } catch (error) {
    const result = failure(error);
    if (result === "failed") {
      console.error("Could not create an organization invitation", error instanceof BackendApiError ? error.status : undefined);
    }
    return result;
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
