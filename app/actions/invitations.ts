"use server";

import { redirect } from "next/navigation";
import { backendApi, BackendApiError } from "@/src/lib/backend-api";
import { isInvitationId, type Invitation } from "@/src/lib/invitations";

export type InvitationDecisionState = "idle" | "declined" | "invalid" | "expired" | "forbidden" | "failed";

export async function decideInvitation(
  id: string,
  _previous: InvitationDecisionState,
  form: FormData,
): Promise<InvitationDecisionState> {
  const decision = form.get("decision");
  if (!isInvitationId(id) || (decision !== "ACCEPTED" && decision !== "REJECTED")) return "invalid";

  let invitation: Invitation;
  try {
    invitation = await backendApi<Invitation>(`/me/invitations/${id}/decision`, {
      method: "POST",
      body: JSON.stringify({ decision }),
    });
  } catch (error) {
    if (error instanceof BackendApiError) {
      if (error.status === 401) return "expired";
      if (error.status === 403) return "forbidden";
      if ([400, 404, 409, 410, 422].includes(error.status)) return "invalid";
    }
    console.error("Could not record the invitation decision");
    return "failed";
  }

  if (invitation?.status !== decision || !isInvitationId(invitation.id) ||
      invitation.id.toLowerCase() !== id.toLowerCase() || !isInvitationId(invitation.organizationId)) {
    console.error("Unexpected invitation decision response");
    return "failed";
  }
  if (decision === "REJECTED") return "declined";

  redirect(`/dashboard?${new URLSearchParams({ module: "organization", organization: invitation.organizationId })}`);
}
