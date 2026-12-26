"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { proposeOrganizationRole } from "@/app/actions/organization-roles";
import { useLocale } from "@/app/components/shared/locale-provider";
import { Modal } from "@/app/components/shared/modal";
import { Select } from "@/app/components/shared/select";
import type { PermissionCatalog, PublishedRole, RoleContent } from "@/src/lib/role-management";
import { permissionLabels, translations } from "@/src/lib/translations";

const button = "rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60";
const primary = `${button} bg-emerald-800 text-white hover:bg-emerald-900`;
const secondary = `${button} border border-stone-400 hover:bg-stone-50`;
const field = "mt-1 block w-full rounded-lg border border-stone-400 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

type Props = {
  organizationId: string;
  languages: string[];
  hierarchyIndex: number;
  grants?: { create?: string; update?: string; delete?: string; approve?: string };
  roles: PublishedRole[] | null;
  catalog: PermissionCatalog | null;
};

export function RoleManager({ organizationId, languages, hierarchyIndex, grants, roles, catalog }: Props) {
  const locale = useLocale();
  const text = translations[locale];
  const labels = permissionLabels[locale];
  const router = useRouter();
  const saveOptions = useRef<HTMLDetailsElement>(null);
  const [selection, setSelection] = useState<PublishedRole | "new" | null>(null);
  const [draft, setDraft] = useState<RoleContent | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const selected = selection === "new" ? null : selection;
  const minimum = Math.max(2, hierarchyIndex + 1);
  const subordinate = selected !== null && selected.hierarchyIndex > hierarchyIndex;
  const canSave = catalog !== null && (selection === "new" ? grants?.create === "any"
    : subordinate && (grants?.update === "any" || grants?.update === "own"));
  const canDelete = subordinate && (grants?.delete === "any" || grants?.delete === "own");
  const canPublish = grants?.approve === "own" || grants?.approve === "any";
  const roleName = (role: PublishedRole) => role.name[locale] || Object.values(role.name).find(Boolean) || text.memberRoleUnavailable;
  const label = (words: Record<string, string>, key: string) => Object.hasOwn(words, key) ? words[key] : key;

  function open(role: PublishedRole | "new") {
    if (role === selection || (draft && draft !== selected &&
        (selected || Object.keys(draft.name).length || draft.description || Object.keys(draft.permissions).length || draft.hierarchyIndex !== minimum) &&
        !window.confirm(text.manageUnsaved))) return;
    setSelection(role);
    setDraft(role === "new" ? { name: {}, description: null, hierarchyIndex: minimum, permissions: {} } : role);
    setMessage("");
    setError("");
  }

  function submit(remove: boolean, publish = false) {
    if (pending || (remove ? !canDelete : !canSave) || !draft) return;
    const name = Object.fromEntries(Object.entries(draft.name).map(([key, value]) => [key, value.trim()]));
    const description = draft.description && Object.fromEntries(Object.entries(draft.description).map(([key, value]) => [key, value.trim()]));
    const hasDescription = description && Object.values(description).some(Boolean);
    if (!remove && (languages.some((language) => !name[language] || (hasDescription && !description[language])) ||
        !Number.isInteger(draft.hierarchyIndex) || draft.hierarchyIndex < minimum || draft.hierarchyIndex > 2147483647)) {
      setError(text.roleProposalInvalid);
      return;
    }
    const target = selected && { id: selected.id, revisionId: selected.revisionId };
    setError("");
    setMessage("");
    startTransition(async () => {
      const content = remove ? null : {
        name, description: hasDescription ? description : null, hierarchyIndex: draft.hierarchyIndex, permissions: draft.permissions,
      };
      const result = publish
        ? await proposeOrganizationRole(organizationId, target, content, true)
        : await proposeOrganizationRole(organizationId, target, content);
      if (result.status === "submitted" || result.status === "published") {
        setConfirmDelete(false);
        setSelection(null);
        setDraft(null);
        setMessage(result.status === "published" ? text.rolePublished : text.roleSubmitted);
        if (result.status === "published") router.refresh();
      } else {
        setError({
          invalid: text.roleProposalInvalid,
          forbidden: text.memberWriteDenied,
          unauthenticated: text.memberExpired,
          conflict: text.manageConflict,
          failed: text.manageError,
        }[result.status]);
      }
    });
  }

  function setPermission(group: string, key: string, value: string | boolean) {
    setDraft((current) => current && ({
      ...current,
      permissions: { ...current.permissions, [group]: { ...current.permissions[group], [key]: value } },
    }));
  }

  return (
    <section className="mt-6" aria-labelledby="roles-heading">
      <p className="max-w-2xl text-sm text-stone-600">{text.rolePublishedHint}</p>
      {message && <p role="status" className="mt-3 text-sm font-medium text-emerald-900">{message}</p>}
      {!catalog && <p role="alert" className="mt-3 text-sm text-red-800">{text.roleCatalogError}</p>}
      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(12rem,1fr)_minmax(0,2.5fr)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="roles-heading" className="text-xl font-semibold">{text.rolesHeading}</h2>
            {catalog && roles && grants?.create === "any" && hierarchyIndex < 2147483647 &&
              <button type="button" className={primary} disabled={pending} onClick={() => open("new")}>{text.roleAdd}</button>}
          </div>
          {roles === null ? <p role="alert" className="mt-3 text-sm text-red-800">{text.memberRolesFailed}</p>
            : roles.length ? <ul className="mt-3 divide-y divide-stone-200 border-y border-stone-200">
              {[...roles].sort((a, b) => a.hierarchyIndex - b.hierarchyIndex || roleName(a).localeCompare(roleName(b), locale)).map((role) => (
                <li key={role.id}>
                  <button type="button" disabled={pending} aria-pressed={selected?.id === role.id}
                    className={`w-full rounded-md px-3 py-3 text-left text-sm font-medium wrap-anywhere focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${selected?.id === role.id ? "bg-emerald-100 text-emerald-950" : "hover:bg-emerald-50"}`}
                    onClick={() => open(role)}>{roleName(role)}</button>
                </li>
              ))}
            </ul> : <p className="mt-3 text-sm text-stone-600">{text.roleEmpty}</p>}
        </div>
        <div className="min-w-0 rounded-xl border border-stone-200 bg-white p-5 sm:p-6">
          <h3 className="text-lg font-semibold">{selection === "new" ? text.roleAdd : selected ? roleName(selected) : text.roleDetails}</h3>
          {!draft ? <p className="mt-2 text-sm text-stone-600">{text.roleSelect}</p> : (
            <form className="mt-4 space-y-5" onSubmit={(event) => {
              event.preventDefault();
              const submitter = (event.nativeEvent as SubmitEvent).submitter;
              if (saveOptions.current) saveOptions.current.open = false;
              submit(false, canPublish && !(submitter instanceof HTMLButtonElement && submitter.value === "draft"));
            }}>
              <fieldset disabled={!canSave || pending} className="space-y-4">
                {selected && !canSave && <p className="text-sm text-stone-600">{text.roleReadOnly}</p>}
                {languages.map((language) => <div key={language} className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-medium">{text.name} ({language})
                    <input required className={field} value={draft.name[language] ?? ""}
                      onChange={(event) => setDraft({ ...draft, name: { ...draft.name, [language]: event.target.value } })} />
                  </label>
                  <label className="text-sm font-medium">{text.roleDescription} ({language})
                    <textarea rows={2} className={field} value={draft.description?.[language] ?? ""}
                      onChange={(event) => setDraft({ ...draft, description: { ...draft.description, [language]: event.target.value } })} />
                  </label>
                </div>)}
                <label className="block text-sm font-medium">{text.roleRank}
                  <input required className={`${field} max-w-32`} type="number" min={canSave ? minimum : 1} max={2147483647}
                    value={Number.isNaN(draft.hierarchyIndex) ? "" : draft.hierarchyIndex}
                    onChange={(event) => setDraft({ ...draft, hierarchyIndex: event.target.valueAsNumber })} />
                  <span className="mt-1 block text-sm font-normal text-stone-600">{text.roleRankHint}</span>
                </label>
              </fieldset>
              {catalog && <section aria-label={text.rolePermissions} className="border-t border-stone-200 pt-4">
                <h4 className="font-semibold">{text.rolePermissions}</h4>
                <p className="mt-1 text-sm text-stone-600">{text.roleApprovalRequiresRead}</p>
                <div className="mt-2 divide-y divide-stone-200">
                  {Object.values(catalog.resources).map((resource) => <details key={resource} className="py-2">
                    <summary className="cursor-pointer rounded text-sm font-medium focus-visible:outline-2 focus-visible:outline-emerald-700">{label(labels.resources, resource)}</summary>
                    <div className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(7rem,1fr)] items-center gap-x-3 gap-y-2">
                      {Object.entries(catalog.actions).map(([action, scopes]) => {
                        const id = `permission-${resource}-${action}`;
                        return <div key={action} className="contents">
                          <label htmlFor={id} className="text-sm">{label(labels.actions, action)}</label>
                          <Select id={id} disabled={!canSave || pending} value={String(draft.permissions[resource]?.[action] ?? "none")}
                            options={scopes.map((scope) => ({ value: scope, label: label(labels.scopes, scope) }))}
                            onValueChange={(value) => setPermission(resource, action, value)} />
                        </div>;
                      })}
                    </div>
                  </details>)}
                  <details className="py-2">
                    <summary className="cursor-pointer rounded text-sm font-medium focus-visible:outline-2 focus-visible:outline-emerald-700">{text.roleAdmin}</summary>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {catalog.admin.map((key) => <label key={key} className="flex items-start gap-2 text-sm">
                        <input type="checkbox" className="mt-0.5 accent-emerald-800" disabled={!canSave || pending || key === "organization.owner"}
                          checked={draft.permissions.admin?.[key] === true} onChange={(event) => setPermission("admin", key, event.target.checked)} />
                        {label(labels.admin, key)}
                      </label>)}
                    </div>
                  </details>
                </div>
              </section>}
              {error && !confirmDelete && <p role="alert" className="text-sm text-red-800">{error}</p>}
              {(canSave || canDelete) && <div className="flex flex-wrap gap-2 border-t border-stone-200 pt-4">
                {canSave && (canPublish ? (
                  <div className="inline-flex">
                    <button type="submit" className={`${primary} rounded-r-none`} disabled={pending}>{text.roleSaveAndApprove}</button>
                    <details ref={saveOptions} className="relative" onKeyDown={(event) => {
                      if (event.key === "Escape" && event.currentTarget.open) {
                        event.currentTarget.open = false;
                        event.currentTarget.querySelector("summary")?.focus();
                      }
                    }}>
                      <summary aria-label={text.roleSaveOptions} className={`${primary} h-full cursor-pointer list-none rounded-l-none border-l border-emerald-600 [&::-webkit-details-marker]:hidden`}
                        aria-disabled={pending} onClick={(event) => { if (pending) event.preventDefault(); }}>
                        <span aria-hidden="true">▾</span>
                      </summary>
                      <div className="absolute right-0 z-10 mt-1 w-max max-w-64 rounded-lg border border-stone-200 bg-white p-1 shadow-lg">
                        <button type="submit" value="draft" disabled={pending} className={`${button} text-left hover:bg-emerald-50`}>{text.roleSubmitForApproval}</button>
                      </div>
                    </details>
                  </div>
                ) : <button type="submit" className={primary} disabled={pending}>{text.roleSaveProposal}</button>)}
                {canDelete && <button type="button" className={`${secondary} text-red-800`} disabled={pending}
                  onClick={() => { setError(""); setConfirmDelete(true); }}>{text.roleDeleteProposal}</button>}
              </div>}
            </form>
          )}
        </div>
      </div>
      <Modal open={confirmDelete} onClose={() => setConfirmDelete(false)} closeDisabled={pending} closeLabel={text.close}
        title={text.roleDeleteProposal} description={text.roleDeleteHint.replace("{name}", selected ? roleName(selected) : "")}>
        {error && confirmDelete && <p role="alert" className="mb-3 text-sm text-red-800">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={pending} className={`${button} bg-red-800 text-white hover:bg-red-900`} onClick={() => submit(true)}>{text.roleDeleteProposal}</button>
          <button type="button" disabled={pending} className={secondary} onClick={() => setConfirmDelete(false)}>{text.cancel}</button>
        </div>
      </Modal>
    </section>
  );
}
