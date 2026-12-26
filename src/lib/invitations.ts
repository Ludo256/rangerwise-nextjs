export type InvitationDecision = "ACCEPTED" | "REJECTED";

export type Invitation = {
  id: string;
  organizationId: string;
  status: "PENDING" | InvitationDecision | "EXPIRED" | "REVOKED";
};

export type PersonalInvitation = Invitation & {
  organizationName: Record<string, string>;
};

export function isInvitationId(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function invitationHref(id?: string) {
  return id ? `/invite?${new URLSearchParams({ id })}` : "/invite";
}

export function invitationAuthHref(mode: "login" | "signup", invitation: string) {
  return `/${mode}?${new URLSearchParams({ invitation })}`;
}
