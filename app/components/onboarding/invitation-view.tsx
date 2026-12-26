"use client";

import Link from "next/link";
import { useActionState } from "react";
import { decideInvitation, type InvitationDecisionState } from "@/app/actions/invitations";
import { Brand } from "@/app/components/shared/brand";
import { useLocale } from "@/app/components/shared/locale-provider";
import { invitationAuthHref, invitationHref, type PersonalInvitation } from "@/src/lib/invitations";
import { translations } from "@/src/lib/translations";

export type InvitationViewState =
  | { kind: "loading" | "invalid" | "forbidden" | "failed" }
  | { kind: "signIn"; id?: string }
  | { kind: "list"; invitations: PersonalInvitation[] }
  | { kind: "detail"; invitation: PersonalInvitation };

const link = "font-semibold text-emerald-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";
const button = "rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60";

function DecideInvitation({ invitation }: { invitation: PersonalInvitation }) {
  const text = translations[useLocale()];
  const [state, action, pending] = useActionState<InvitationDecisionState, FormData>(decideInvitation.bind(null, invitation.id), "idle");
  const status = state === "declined" ? "REJECTED" : invitation.status;
  if (status !== "PENDING") {
    return <p role="status" className="text-sm text-stone-600">{{
      ACCEPTED: text.invitationStatusAccepted,
      REJECTED: text.invitationDeclined,
      EXPIRED: text.invitationStatusExpired,
      REVOKED: text.invitationStatusRevoked,
    }[status]}</p>;
  }

  const errors = {
    invalid: text.invitationInvalid,
    forbidden: text.invitationVerifiedEmailRequired,
    failed: text.invitationDecisionFailed,
  };
  return (
    <form action={action} className="space-y-3">
      <p className="text-sm text-stone-600">{text.invitationDecisionHint}</p>
      {state === "expired" ? <p role="alert" className="text-sm text-red-800">
        {text.memberExpired} <Link className={link} href={invitationAuthHref("login", invitation.id)}>{text.signIn}</Link>
      </p> : state !== "idle" && state !== "declined" && <p role="alert" className="text-sm text-red-800">{errors[state]}</p>}
      <div className="flex flex-wrap gap-3">
        <button name="decision" value="ACCEPTED" className={`${button} bg-emerald-800 text-white hover:bg-emerald-900`} disabled={pending}>{text.acceptInvitation}</button>
        <button name="decision" value="REJECTED" className={`${button} border border-stone-400 hover:bg-stone-50`} disabled={pending}>{text.declineInvitation}</button>
      </div>
    </form>
  );
}

export function InvitationView({ state }: { state: InvitationViewState }) {
  const locale = useLocale();
  const text = translations[locale];
  const organizationName = ({ organizationName: name }: PersonalInvitation) =>
    name[locale] || Object.values(name).find(Boolean) || text.organization;
  return (
    <main className="flex-1 bg-stone-50 px-5 py-12 text-stone-900">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6"><Brand /></div>
        <h1 className="text-3xl font-semibold tracking-tight">{text.joinOrganization}</h1>
        <div className="mt-5 space-y-4 rounded-xl border border-stone-200 bg-white p-5 sm:p-6">
          {state.kind === "loading" && <p role="status">{text.invitationChecking}</p>}
          {state.kind === "invalid" && <p role="alert" className="text-red-800">{text.invitationInvalid}</p>}
          {state.kind === "forbidden" && <p role="alert" className="text-red-800">{text.invitationVerifiedEmailRequired}</p>}
          {state.kind === "failed" && <p role="alert" className="text-red-800">{text.invitationLookupError}</p>}
          {state.kind === "signIn" && <>
            <p className="text-stone-600">{text.invitationReadyDescription}</p>
            <div className="flex flex-wrap gap-4">
              <Link className={link} href={invitationAuthHref("login", state.id ?? "pending")}>{text.signIn}</Link>
              <Link className={link} href={invitationAuthHref("signup", state.id ?? "pending")}>{text.createAccount}</Link>
            </div>
          </>}
          {state.kind === "list" && <>
            <h2 className="text-xl font-semibold">{text.pendingInvitations}</h2>
            {state.invitations.length === 0 ? <p className="text-stone-600">{text.noPendingInvitations}</p> :
              <ul className="divide-y divide-stone-200">
                {state.invitations.map((invitation) => <li key={invitation.id} className="py-3 wrap-anywhere">
                  <Link className={link} href={invitationHref(invitation.id)}>{organizationName(invitation)}</Link>
                </li>)}
              </ul>}
          </>}
          {state.kind === "detail" && <>
            <h2 className="text-xl font-semibold wrap-anywhere">{organizationName(state.invitation)}</h2>
            <DecideInvitation key={state.invitation.id} invitation={state.invitation} />
          </>}
        </div>
        {state.kind !== "signIn" && state.kind !== "loading" && <div className="mt-4 flex flex-wrap gap-4 text-sm">
          {state.kind !== "list" && <Link className={link} href={invitationHref()}>{text.pendingInvitations}</Link>}
          <Link className={link} href="/dashboard">{text.openDashboard}</Link>
        </div>}
      </div>
    </main>
  );
}
