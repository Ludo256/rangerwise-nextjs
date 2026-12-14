"use client";

import { useActionState } from "react";
import { updateUsage, updateUsageAssignment } from "../actions/trails/usages";
import { useLocale } from "./locale-provider";
import { translations, type Locale } from "@/src/lib/translations";
import type { Usage, UsageAssignment, UsageState } from "@/src/services/trails/trail-usages";

const initialState: UsageState = { status: "idle" };
const input = "rounded-lg border border-stone-400 bg-white px-3 py-2 text-sm text-stone-900";
const button = "rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60";

function Feedback({ state }: { state: UsageState }) {
  const text = translations[useLocale()];
  if (state.status === "idle") return null;
  const messages = {
    success: text.reportOptionSaved, invalid: text.trailUsageInvalid,
    forbidden: text.organizationForbidden, conflict: text.trailUsageConflict, error: text.reportOptionError,
  };
  return <p role={state.status === "success" ? "status" : "alert"} className={`mt-2 text-sm ${state.status === "success" ? "text-emerald-800" : "text-red-800"}`}>{messages[state.status]}</p>;
}

function UsageIcon({ usage }: { usage: Usage }) {
  if (!usage.iconSvg) return null;
  // SVG is validated server-side and rendered as an image, never inline.
  // eslint-disable-next-line @next/next/no-img-element -- A small uploaded SVG is already optimized.
  return <img alt="" className="h-8 w-8 object-contain" src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(usage.iconSvg)}`} />;
}

function UsageOptionForm({ tenantId, languages, usage }: { tenantId: string; languages: Locale[]; usage?: Usage }) {
  const text = translations[useLocale()];
  const [state, action, pending] = useActionState(updateUsage, initialState);
  return <form action={action} className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4">
    <input type="hidden" name="tenantId" value={tenantId} />
    <input type="hidden" name="id" value={usage?.id ?? ""} />
    <div className="grid gap-3 sm:grid-cols-2">
      {(["en", "fr"] as const).map((language) => <label key={language} className="flex flex-col gap-1 text-sm font-medium">
        {text.name} ({language === "en" ? text.english : text.french}) {languages.includes(language) && `— ${text.trailRequired}`}
        <input className={input} name={language} maxLength={120} required={languages.includes(language)} defaultValue={usage?.[language] ?? ""} />
      </label>)}
    </div>
    <label className="flex flex-col gap-1 text-sm font-medium">{text.trailUsageIcon}
      <input className={input} type="file" name="icon" accept=".svg,image/svg+xml" />
    </label>
    {usage?.iconSvg && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="removeIcon" value="yes" />{text.trailUsageRemoveIcon}</label>}
    <button className={button} type="submit" name="kind" value="save" disabled={pending}>{pending ? text.saving : text.reportOptionSave}</button>
    <Feedback state={state} />
  </form>;
}

function UsageOptionRow({ tenantId, languages, usage, canUpdate, canDelete }: {
  tenantId: string; languages: Locale[]; usage: Usage; canUpdate: boolean; canDelete: boolean;
}) {
  const locale = useLocale();
  const text = translations[locale];
  const [state, action, pending] = useActionState(updateUsage, initialState);
  return <li className="space-y-3 rounded-xl border border-stone-200 p-4">
    <div className="flex items-center gap-3"><UsageIcon usage={usage} /><span className="font-medium">{usage[locale] || usage[locale === "en" ? "fr" : "en"] || "—"}</span></div>
    {languages.some((language) => !usage[language]?.trim()) && <p className="text-sm text-amber-800">{text.reportOptionMissingTranslation}</p>}
    {canUpdate && <details><summary className="cursor-pointer text-sm font-medium">{text.reportOptionEdit}</summary>
      <div className="mt-3"><UsageOptionForm tenantId={tenantId} languages={languages} usage={usage} /></div>
    </details>}
    {canDelete && <form action={action} onSubmit={(event) => { if (!window.confirm(text.confirmDeleteReportOption)) event.preventDefault(); }}>
      <input type="hidden" name="tenantId" value={tenantId} /><input type="hidden" name="id" value={usage.id} />
      <button className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-800 disabled:opacity-60" type="submit" name="kind" value="delete" disabled={pending}>{text.reportOptionDelete}</button>
      <Feedback state={state} />
    </form>}
  </li>;
}

export function TrailUsageOptions({ tenantId, languages, usages, canCreate, canUpdate, canDelete }: {
  tenantId: string; languages: Locale[]; usages: Usage[]; canCreate: boolean; canUpdate: boolean; canDelete: boolean;
}) {
  const text = translations[useLocale()];
  return <section className="mt-4 max-w-4xl rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
    <h2 className="text-lg font-semibold">{text.trailUsages}</h2><p className="mt-2 text-sm text-stone-600">{text.trailUsageDescription}</p>
    {canCreate && <details className="mt-4"><summary className="cursor-pointer text-sm font-semibold">{text.trailUsageAdd}</summary>
      <div className="mt-3"><UsageOptionForm tenantId={tenantId} languages={languages} /></div>
    </details>}
    {usages.length ? <ul className="mt-4 space-y-3">{usages.map((usage) => <UsageOptionRow key={usage.id} tenantId={tenantId} languages={languages} usage={usage} canUpdate={canUpdate} canDelete={canDelete} />)}</ul> :
      <p className="mt-4 text-sm text-stone-600">{text.reportOptionsEmpty}</p>}
  </section>;
}

function AssignmentForm({ tenantId, trailId, languages, usage, assignment, canUpdate }: {
  tenantId: string; trailId: string; languages: Locale[]; usage: Usage; assignment: UsageAssignment; canUpdate: boolean;
}) {
  const locale = useLocale();
  const text = translations[locale];
  const [state, action, pending] = useActionState(updateUsageAssignment, initialState);
  return <li className="rounded-xl border border-stone-200 p-3">
    <div className="flex items-center gap-3"><UsageIcon usage={usage} /><span className="font-medium">{usage[locale] || usage[locale === "en" ? "fr" : "en"] || "—"}</span></div>
    {(assignment.commentEn || assignment.commentFr) && languages.some((language) => !(language === "en" ? assignment.commentEn : assignment.commentFr)?.trim()) &&
      <p className="mt-1 text-sm text-amber-800">{text.reportOptionMissingTranslation}</p>}
    {canUpdate ? <form action={action} className="mt-3 space-y-2">
      <input type="hidden" name="tenantId" value={tenantId} /><input type="hidden" name="trailId" value={trailId} /><input type="hidden" name="usageId" value={usage.id} />
      <p className="text-sm text-stone-600">{text.trailUsageCommentHint}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {(["en", "fr"] as const).map((language) => <label className="flex flex-col gap-1 text-sm font-medium" key={language}>
          {text.trailUsageComment} ({language === "en" ? text.english : text.french}) {languages.includes(language) && `— ${text.trailRequired}`}
          <textarea className={input} name={language} maxLength={2000} defaultValue={language === "en" ? assignment.commentEn ?? "" : assignment.commentFr ?? ""} />
        </label>)}
      </div>
      <div className="flex gap-2"><button className={button} type="submit" name="kind" value="save" disabled={pending}>{text.reportOptionSave}</button>
        <button className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-800 disabled:opacity-60" type="submit" name="kind" value="remove" disabled={pending}>{text.trailUsageRemove}</button></div>
      <Feedback state={state} />
    </form> : <p className="mt-2 text-sm text-stone-600">{(locale === "en" ? assignment.commentEn : assignment.commentFr) || (locale === "en" ? assignment.commentFr : assignment.commentEn)}</p>}
  </li>;
}

function AddAssignment({ tenantId, trailId, usages }: { tenantId: string; trailId: string; usages: Usage[] }) {
  const locale = useLocale();
  const text = translations[locale];
  const [state, action, pending] = useActionState(updateUsageAssignment, initialState);
  if (!usages.length) return null;
  return <form action={action} className="mt-3 flex flex-wrap gap-2">
    <input type="hidden" name="tenantId" value={tenantId} /><input type="hidden" name="trailId" value={trailId} />
    <input type="hidden" name="en" value="" /><input type="hidden" name="fr" value="" />
    <label className="sr-only" htmlFor={`usage-${trailId}`}>{text.trailUsageSelect}</label>
    <select className={input} id={`usage-${trailId}`} name="usageId" defaultValue="" required>
      <option value="" disabled>{text.trailUsageSelect}</option>
      {usages.map((usage) => <option value={usage.id} key={usage.id}>{usage[locale] || usage[locale === "en" ? "fr" : "en"] || "—"}</option>)}
    </select>
    <button type="submit" name="kind" value="add" className={button} disabled={pending}>{text.trailUsageAdd}</button>
    <Feedback state={state} />
  </form>;
}

export function TrailUsageAssignments({ tenantId, trailId, languages, usages, assignments, canUpdate }: {
  tenantId: string; trailId: string; languages: Locale[]; usages: Usage[]; assignments: UsageAssignment[]; canUpdate: boolean;
}) {
  const text = translations[useLocale()];
  const assigned = assignments.filter((assignment) => assignment.trailId === trailId);
  return <section className="mt-5 border-t border-stone-200 pt-4">
    <h5 className="font-medium">{text.trailUsages}</h5>
    {assigned.length ? <ul className="mt-3 space-y-2">{assigned.map((assignment) => {
      const usage = usages.find((item) => item.id === assignment.usageId);
      return usage && <AssignmentForm key={usage.id} tenantId={tenantId} trailId={trailId} languages={languages} usage={usage} assignment={assignment} canUpdate={canUpdate} />;
    })}</ul> : <p className="mt-2 text-sm text-stone-600">{text.trailUsageNone}</p>}
    {canUpdate && <AddAssignment key={trailId} tenantId={tenantId} trailId={trailId} usages={usages.filter((usage) => !assigned.some((item) => item.usageId === usage.id))} />}
  </section>;
}
