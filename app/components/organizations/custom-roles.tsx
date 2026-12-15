"use client";

import { useActionState, useState } from "react";
import { updateCustomRole } from "@/app/actions/organizations";
import { useLocale } from "@/app/components/shared/locale-provider";
import {
  permissionGroups,
  permissionKeys,
  permissionLevels,
  permissionOperations,
  type ControlLevel,
  type Permission,
  type PermissionGroup,
  type PermissionOperation,
  type Permissions,
} from "@/src/lib/role-permissions";
import { locales, translations, type Locale } from "@/src/lib/translations";
import type { RoleActionState } from "@/src/services/roles";
import type { CustomRole } from "@/src/services/organizations";

const initialState: RoleActionState = { status: "idle" };
const inputClass = "rounded-lg border border-stone-400 bg-white px-3 py-2 text-sm text-stone-900";
const buttonClass = "rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60";

function permissionLabels(text: (typeof translations)[Locale]) {
  const groups: Record<PermissionGroup, string> = {
    trails: text.trails,
    trail_condition_tags: text.commentLabels,
    trail_condition_updates: text.trailConditionReports,
    trail_statuses: text.reportStatuses,
    trail_usages: text.trailUsages,
    trail_reports: text.publicObservations,
    roads: text.roads,
    road_condition_tags: text.roadConditionTags,
    road_condition_updates: text.roadConditionUpdates,
    road_statuses: text.roadStatuses,
    access_points: text.accessPoints,
    access_point_condition_tags: text.accessPointConditionTags,
    access_point_condition_updates: text.accessPointConditionUpdates,
    access_point_statuses: text.accessPointStatuses,
    displays: text.displays,
    organizations: text.organizations,
    roles: text.roles,
    organization_members: text.organizationMembers,
  };
  const actions: Record<PermissionOperation, string> = {
    read: text.permissionRead,
    create: text.permissionCreate,
    update: text.permissionUpdate,
    delete: text.permissionDelete,
    publish: text.permissionPublish,
    unpublish: text.permissionUnpublish,
    moderate: text.permissionModerate,
    manage_required_languages: text.permissionManageRequiredLanguages,
    assign: text.permissionAssignRoles,
  };
  const levels: Record<ControlLevel, string> = {
    none: text.permissionNone,
    own: text.permissionOwn,
    any: text.permissionAny,
  };
  return { groups, actions, levels };
}

function Feedback({ state }: { state: RoleActionState }) {
  const text = translations[useLocale()];
  if (state.status === "idle") return null;
  const messages = {
    success: text.roleSaved, invalid: text.roleInvalid, forbidden: text.organizationForbidden,
    conflict: text.roleConflict, error: text.organizationError,
  };
  return <p role={state.status === "success" ? "status" : "alert"} className={`mt-2 text-sm ${state.status === "success" ? "text-emerald-800" : "text-red-800"}`}>{messages[state.status]}</p>;
}

function OwnerRole() {
  const text = translations[useLocale()];
  const { groups, actions, levels } = permissionLabels(text);
  const languageNames: Record<Locale, string> = { en: text.english, fr: text.french };
  return <section aria-labelledby="owner-role-heading">
    <h3 id="owner-role-heading" className="font-semibold">{text.owner}</h3>
    <p className="mt-1 text-sm text-stone-600">{text.ownerRoleDescription}</p>
    <dl className="mt-3 text-sm">
      {locales.map((locale) => <div key={locale} className="flex gap-2">
        <dt>{languageNames[locale]}:</dt>
        <dd>{translations[locale].owner}</dd>
      </div>)}
    </dl>
    <h4 className="mt-3 font-semibold">{text.rolePermissions}</h4>
    <dl className="mt-3 space-y-2 text-sm">
      {permissionGroups.map((group) => <div key={group}>
        <dt className="font-medium">{groups[group]}</dt>
        <dd>{permissionOperations[group].map((operation) => `${actions[operation]}: ${levels.any}`).join(", ")}</dd>
      </div>)}
      <div><dt className="font-medium">{text.permissionManagePublicPermissions}</dt><dd>{levels.any}</dd></div>
    </dl>
  </section>;
}

function RoleForm({ tenantId, languages, role, canSave, onCancel, onCreated }: { tenantId: string; languages: Locale[]; role?: CustomRole; canSave: boolean; onCancel: () => void; onCreated: () => void }) {
  const locale = useLocale();
  const text = translations[locale];
  const [names, setNames] = useState({ en: role?.en ?? "", fr: role?.fr ?? "" });
  const [permissions, setPermissions] = useState<Permissions>(() => Object.fromEntries(
    permissionKeys.map((permission) => [permission, role?.[permission] ?? "none"]),
  ) as Permissions);
  const [state, action, pending] = useActionState(async (previous: RoleActionState, formData: FormData) => {
    const result = await updateCustomRole(previous, formData);
    if (!role && result.status === "success") onCreated();
    return result;
  }, initialState);
  const { groups, actions, levels } = permissionLabels(text);
  const permissionControl = (permission: Permission) => <>
    <select name={permission} value={permissions[permission]}
      onChange={(event) => setPermissions((current) => ({
        ...current,
        [permission]: event.target.value as ControlLevel,
      }))}
      className={`${inputClass} min-w-32`}>
      {permissionLevels[permission].map((level) => <option key={level} value={level}>{levels[level]}</option>)}
    </select>
  </>;
  return <div>
    <h3 className="mb-4 text-lg font-semibold">{role ? role[locale] || role.en || role.fr || "—" : text.roleAdd}</h3>
    {/* React resets action forms even when the action returns a validation error. */}
    <form action={action} onReset={(event) => event.preventDefault()} className="space-y-4">
      <input type="hidden" name="kind" value="roleSave" />
      <input type="hidden" name="tenantId" value={tenantId} />
      {role && <input type="hidden" name="id" value={role.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        {(["en", "fr"] as const).map((language) => <label key={language} className="flex flex-col gap-1 text-sm font-medium">
          {text.name} ({language === "en" ? text.english : text.french}) {languages.includes(language) && `— ${text.trailRequired}`}
          <input name={language} className={inputClass} value={names[language]} onChange={(event) => setNames({ ...names, [language]: event.target.value })} maxLength={120} required={languages.includes(language)} />
        </label>)}
      </div>
      <fieldset>
        <legend className="font-semibold">{text.rolePermissions}</legend>
        <p className="mt-1 text-sm text-stone-600">{text.permissionGrantHint}</p>
        <div className="mt-3 space-y-3">
          {permissionGroups.map((group) => <fieldset key={group} className="rounded-lg border border-stone-200 p-3">
            <legend className="px-1 text-sm font-medium">{groups[group]}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {permissionOperations[group].map((operation) => {
                const permission = `${group}_${operation}` as Permission;
                return <label key={permission} className="flex flex-col gap-1 text-sm">
                  <span>{actions[operation]}</span>
                  {permissionControl(permission)}
                </label>;
              })}
            </div>
          </fieldset>)}
          <fieldset className="rounded-lg border border-stone-200 p-3">
            <legend className="px-1 text-sm font-medium">{text.permissionManagePublicPermissions}</legend>
            <label className="flex flex-col gap-1 text-sm">
              <span>{text.permissionManagePublicPermissions}</span>
              {permissionControl("public_permissions_manage")}
            </label>
          </fieldset>
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        {canSave && <button type="submit" className={buttonClass} disabled={pending}>{pending ? text.saving : text.roleSave}</button>}
        {!role && <button type="button" className="rounded-lg border border-stone-400 px-4 py-2 text-sm font-medium" onClick={onCancel}>{text.cancel}</button>}
      </div>
    </form>
    <Feedback state={state} />
  </div>;
}

function DeleteRole({ tenantId, role, onDeleted }: { tenantId: string; role: CustomRole; onDeleted: () => void }) {
  const text = translations[useLocale()];
  const [state, action, pending] = useActionState(async (previous: RoleActionState, formData: FormData) => {
    const result = await updateCustomRole(previous, formData);
    if (result.status === "success") onDeleted();
    return result;
  }, initialState);
  return <div className="mt-4 border-t border-stone-200 pt-4">
    <form action={action} onSubmit={(event) => { if (!window.confirm(text.roleDeleteConfirm)) event.preventDefault(); }}>
      <input type="hidden" name="kind" value="roleDelete" />
      <input type="hidden" name="tenantId" value={tenantId} />
      <input type="hidden" name="id" value={role.id} />
      <button type="submit" className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-800 hover:bg-red-50 disabled:opacity-60" disabled={pending}>{pending ? text.saving : text.roleDelete}</button>
    </form>
    <Feedback state={state} />
  </div>;
}

export function CustomRoles({ tenantId, languages, roles, canCreate, canUpdate, canDelete }: {
  tenantId: string;
  languages: Locale[];
  roles: CustomRole[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}) {
  const locale = useLocale();
  const text = translations[locale];
  const [selection, setSelection] = useState("owner");
  const [notice, setNotice] = useState("");
  const selectedRole = roles.find((role) => role.id === selection);
  const ownerSelected = selection !== "new" && !selectedRole;
  const select = (value: string) => {
    setNotice("");
    setSelection(value);
  };
  const listButtonClass = "w-full rounded-lg px-3 py-2.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";
  return <div className="mt-4 max-w-5xl rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6">
    <p className="text-sm text-stone-600">{text.rolesDescription}</p>
    {notice && <p role="status" className="mt-3 text-sm text-emerald-800">{notice}</p>}
    <div className="mt-4 grid gap-5 md:grid-cols-[minmax(12rem,15rem)_minmax(0,1fr)]">
      <nav aria-label={text.roles} className="rounded-xl border border-stone-200 bg-stone-50 p-3">
        <h3 className="px-3 pb-2 text-sm font-semibold text-stone-600">{text.roles}</h3>
        <ul className="space-y-1">
          <li><button type="button" aria-current={ownerSelected ? "true" : undefined} className={`${listButtonClass} ${ownerSelected ? "bg-emerald-100 font-semibold text-emerald-900" : "hover:bg-white"}`} onClick={() => select("owner")}>{text.owner}</button></li>
          {roles.map((role) => <li key={role.id}>
            <button type="button" aria-current={selection === role.id ? "true" : undefined} className={`${listButtonClass} ${selection === role.id ? "bg-emerald-100 font-semibold text-emerald-900" : "hover:bg-white"}`} onClick={() => select(role.id)}>
              <span className="block break-words">{role[locale] || role[locale === "en" ? "fr" : "en"] || "—"}</span>
              {languages.some((language) => !role[language]?.trim()) && <span className="mt-1 block text-xs text-amber-800">{text.trailMissingTranslation}</span>}
            </button>
          </li>)}
        </ul>
        {!roles.length && <p className="px-3 py-2 text-sm text-stone-600">{text.rolesEmpty}</p>}
        {canCreate && <button type="button" className={`${buttonClass} mt-3 w-full`} onClick={() => select("new")}>{text.roleAdd}</button>}
      </nav>
      <div className="min-w-0 rounded-xl border border-stone-200 p-4 sm:p-5">
        {selection === "new" ? <RoleForm key="new" tenantId={tenantId} languages={languages} canSave={canCreate} onCancel={() => select("owner")} onCreated={() => {
          setSelection((current) => current === "new" ? "owner" : current);
          setNotice(text.roleSaved);
        }} /> : selectedRole ? <div key={selectedRole.id}>
          <RoleForm tenantId={tenantId} languages={languages} role={selectedRole} canSave={canUpdate} onCancel={() => select("owner")} onCreated={() => {}} />
          {canDelete && <DeleteRole tenantId={tenantId} role={selectedRole} onDeleted={() => {
            setSelection((current) => current === selectedRole.id ? "owner" : current);
            setNotice(text.roleDeleted);
          }} />}
        </div> : <OwnerRole />}
      </div>
    </div>
  </div>;
}
