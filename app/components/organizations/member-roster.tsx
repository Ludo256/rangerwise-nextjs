"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { inviteOrganizationMember, removeOrganizationMember, type MemberResult } from "@/app/actions/organization-members";
import { useLocale } from "@/app/components/shared/locale-provider";
import { Modal } from "@/app/components/shared/modal";
import { Select } from "@/app/components/shared/select";
import { translations } from "@/src/lib/translations";
import { invitationHref } from "@/src/lib/invitations";
import type { Member, MemberRole } from "@/src/lib/organization-members";

const primary = "rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60";
const secondary = "rounded-lg border border-stone-400 px-3 py-2 text-sm font-medium hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60";

type Props = {
  organizationId: string;
  members: Member[];
  roles: MemberRole[];
  memberError: "forbidden" | "failed" | null;
  rolesUnavailable: boolean;
  currentMembershipId: string;
  hierarchyIndex: number;
  canInvite: boolean;
  canRemove: boolean;
};

export function MemberRoster({ organizationId, members, roles, memberError, rolesUnavailable, currentMembershipId, hierarchyIndex, canInvite, canRemove }: Props) {
  const locale = useLocale();
  const text = translations[locale];
  const router = useRouter();
  const [dialog, setDialog] = useState<"invite" | Member | null>(null);
  const [roleId, setRoleId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [pending, startTransition] = useTransition();
  const roleName = (role: MemberRole) => role.name[locale] || Object.values(role.name).find(Boolean) || text.memberRoleUnavailable;
  const rolesById = new Map(roles.map((role) => [role.id, role]));
  const options = roles.filter((role) => role.hierarchyIndex > hierarchyIndex)
    .map((role) => ({ value: role.id, label: roleName(role) }));
  options.sort((a, b) => a.label.localeCompare(b.label, locale));

  function open(next: "invite" | Member) {
    setError("");
    setNotice("");
    setRoleId("");
    setDialog(next);
  }

  function submit(run: () => Promise<MemberResult>) {
    setError("");
    startTransition(async () => {
      const result = await run();
      if (typeof result === "object") {
        setShareUrl(new URL(invitationHref(result.invitationId), window.location.origin).href);
        setNotice(text.memberInvitationCreated);
        setDialog(null);
        return;
      }
      if (result === "removed") {
        setDialog(null);
        setNotice(text.memberRemoved);
        router.refresh();
        return;
      }
      setError({
        invalid: dialog === "invite" ? text.memberInviteInvalid : text.memberWriteFailed,
        expired: text.memberExpired,
        forbidden: text.memberWriteDenied,
        notFound: dialog === "invite" ? text.memberInviteNotFound : text.memberNotFound,
        failed: dialog === "invite" ? text.memberInviteFailed : text.memberWriteFailed,
      }[result]);
    });
  }

  const inviting = dialog === "invite";
  return (
    <section aria-labelledby="members-heading" className="mt-6 max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="members-heading" className="text-xl font-semibold tracking-tight">{text.memberHeading}</h2>
          <p className="mt-1 text-sm text-stone-600">{text.memberIntro}</p>
        </div>
        {canInvite && options.length > 0 && <button type="button" className={primary} disabled={pending} onClick={() => open("invite")}>{text.inviteMember}</button>}
      </div>
      {notice && <p role="status" className="mt-4 text-sm font-medium text-emerald-900">{notice}</p>}
      {shareUrl && <label className="mt-2 block max-w-xl text-sm font-medium">
        {text.memberShareLink}
        <input readOnly value={shareUrl} onFocus={(event) => event.currentTarget.select()} className="mt-1 block w-full rounded-lg border border-stone-400 bg-white px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700" />
      </label>}
      {rolesUnavailable ? <p role="alert" className="mt-4 text-sm text-red-800">{text.memberRolesFailed}</p>
        : canInvite && options.length === 0 && <p className="mt-4 text-sm text-stone-600">{text.memberNoRoles}</p>}
      {memberError ? (
        <p role="alert" className="mt-4 text-sm text-red-800">{memberError === "forbidden" ? text.memberReadDenied : text.memberReadFailed}</p>
      ) : members.length === 0 ? (
        <p className="mt-5 rounded-xl border border-stone-200 bg-white p-5 text-sm text-stone-600">{text.memberEmpty}</p>
      ) : (
        <ul aria-label={text.memberHeading} className="mt-5 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
          {[...members].sort((a, b) => a.displayName.localeCompare(b.displayName, locale)).map((member) => {
            const role = rolesById.get(member.roleId);
            return (
              <li key={member.id} className="grid gap-2 px-4 py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0 wrap-anywhere">
                  <p className="text-sm font-semibold">{member.displayName}</p>
                  {member.email && <p className="mt-0.5 text-sm text-stone-600">{member.email}</p>}
                </div>
                <p className="w-fit max-w-full rounded-md bg-emerald-50 px-2 py-1 text-sm text-emerald-900 wrap-anywhere">{role ? roleName(role) : text.memberRoleUnavailable}</p>
                <div>
                  {canRemove && member.id !== currentMembershipId && (!role || role.hierarchyIndex > hierarchyIndex) &&
                    <button type="button" className={secondary} aria-label={`${text.memberRemove}: ${member.displayName}`} disabled={pending} onClick={() => open(member)}>{text.memberRemove}</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Modal
        open={dialog !== null}
        onClose={() => setDialog(null)}
        title={inviting ? text.inviteMember : text.memberRemove}
        description={inviting ? text.invitationHint : text.memberRemoveHint.replace("{name}", dialog?.displayName ?? "")}
        closeLabel={text.close}
        closeDisabled={pending}
      >
        {dialog && <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          if (dialog === "invite") {
            const form = new FormData(event.currentTarget);
            submit(() => inviteOrganizationMember(organizationId, form));
          } else {
            submit(() => removeOrganizationMember(organizationId, dialog.id));
          }
        }}>
          {inviting && <>
            <label className="block text-sm font-medium">
              {text.email}
              <input className="mt-1 block w-full rounded-lg border border-stone-400 bg-white px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700" type="email" name="email" maxLength={254} required disabled={pending} />
            </label>
            <div>
              <label htmlFor="member-role" className="block text-sm font-medium">{text.memberRole}</label>
              <Select id="member-role" name="roleId" className="mt-1 w-full" value={roleId} onValueChange={setRoleId} disabled={pending} options={[{ value: "", label: text.memberChooseRole }, ...options]} />
            </div>
          </>}
          {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={inviting ? primary : "rounded-lg bg-red-800 px-4 py-2 text-sm font-semibold text-white hover:bg-red-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-800 disabled:opacity-60"} disabled={pending || (inviting && !roleId)}>
              {pending ? text.saving : inviting ? text.memberCreateInvitation : text.memberRemove}
            </button>
            <button type="button" className={secondary} disabled={pending} onClick={() => setDialog(null)}>{text.cancel}</button>
          </div>
        </form>}
      </Modal>
    </section>
  );
}
