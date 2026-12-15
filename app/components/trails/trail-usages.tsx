"use client";

import { useActionState, useCallback, useId, useRef, useState, type ReactNode } from "react";
import { updateUsage, updateUsageAssignment } from "@/app/actions/trails/usages";
import { useLocale } from "@/app/components/shared/locale-provider";
import { Select } from "@/app/components/shared/select";
import { Collapsible } from "@/app/components/shared/collapsible";
import { useToast } from "@/app/components/shared/toast";
import { translations, type Locale } from "@/src/lib/translations";
import type { Usage, UsageAssignment, UsageState } from "@/src/services/trails/trail-usages";

const initialState: UsageState = { status: "idle" };
const input = "rounded-lg border border-stone-400 bg-white px-3 py-2 text-sm text-stone-900";
const button = "rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60";

function Feedback({ state, assignment = false }: { state: UsageState; assignment?: boolean }) {
  const text = translations[useLocale()];
  if (state.status === "idle" || state.status === "success") return null;
  const messages = {
    invalid: assignment ? text.trailUsageAssignmentInvalid : text.trailUsageInvalid,
    forbidden: text.organizationForbidden,
    conflict: assignment ? text.trailUsageAssignmentConflict : text.trailUsageConflict,
    error: assignment ? text.trailUsageAssignmentError : text.trailUsageError,
  };
  return <p role="alert" className="mt-2 text-sm text-red-800">{messages[state.status]}</p>;
}

function UsageIcon({ usage }: { usage: Usage }) {
  if (!usage.iconSvg) return null;
  // SVG is validated server-side and rendered as an image, never inline.
  // eslint-disable-next-line @next/next/no-img-element -- A small uploaded SVG is already optimized.
  return <img alt="" className="h-8 w-8 object-contain" src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(usage.iconSvg)}`} />;
}

function UsageOptionForm({ tenantId, languages, usage, onDirty, onSaved, deleteAction }: {
  tenantId: string; languages: Locale[]; usage?: Usage; onDirty: () => void; onSaved: (id?: string) => void; deleteAction?: ReactNode;
}) {
  const text = translations[useLocale()];
  const formId = useId();
  const showToast = useToast();
  const [names, setNames] = useState({ en: usage?.en ?? "", fr: usage?.fr ?? "" });
  const [state, action, pending] = useActionState(async (previous: UsageState, data: FormData) => {
    const result = await updateUsage(previous, data);
    if (result.status === "success") {
      showToast({ type: "success", message: text.trailUsageSaved });
      onSaved(result.id);
    }
    return result;
  }, initialState);
  return <>
  <form id={formId} action={action} onChange={onDirty} className="mt-4 space-y-4">
    <input type="hidden" name="tenantId" value={tenantId} />
    <input type="hidden" name="id" value={usage?.id ?? ""} />
    <div className="grid gap-3 sm:grid-cols-2">
      {(["en", "fr"] as const).map((language) => <label key={language} className="flex flex-col gap-1 text-sm font-medium">
        {text.name} ({language === "en" ? text.english : text.french}) {languages.includes(language) && `— ${text.trailRequired}`}
        <input className={input} name={language} maxLength={120} required={languages.includes(language)} value={names[language]}
          onChange={(event) => setNames((current) => ({ ...current, [language]: event.target.value }))} />
      </label>)}
    </div>
    <label className="flex flex-col gap-1 text-sm font-medium">{text.trailUsageIcon}
      <input className={input} type="file" name="icon" accept=".svg,image/svg+xml" />
    </label>
    {usage?.iconSvg && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="removeIcon" value="yes" />{text.trailUsageRemoveIcon}</label>}
    <Feedback state={state} />
  </form>
  <div className="mt-5 flex flex-wrap items-start gap-3">
    <button form={formId} className={button} type="submit" name="kind" value="save" disabled={pending}>{pending ? text.saving : text.trailUsageSave}</button>
    {deleteAction}
  </div>
  </>;
}

function UsageDeleteForm({ tenantId, usage, onDeleted }: {
  tenantId: string; usage: Usage; onDeleted: (id: string) => void;
}) {
  const text = translations[useLocale()];
  const showToast = useToast();
  const [state, action, pending] = useActionState(async (previous: UsageState, data: FormData) => {
    const result = await updateUsage(previous, data);
    if (result.status === "success") {
      showToast({ type: "success", message: text.trailUsageDeleted });
      onDeleted(usage.id);
    }
    return result;
  }, initialState);
  return <form action={action} onSubmit={(event) => { if (!window.confirm(text.trailUsageDeleteConfirm)) event.preventDefault(); }}>
    <input type="hidden" name="tenantId" value={tenantId} /><input type="hidden" name="id" value={usage.id} />
    <button className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-800 hover:bg-red-50 disabled:opacity-60" type="submit" name="kind" value="delete" disabled={pending}>{pending ? text.saving : text.trailUsageDelete}</button>
    <Feedback state={state} />
  </form>;
}

export function TrailUsageOptions({ tenantId, languages, usages, canCreate, canUpdate, canDelete }: {
  tenantId: string; languages: Locale[]; usages: Usage[]; canCreate: boolean; canUpdate: boolean; canDelete: boolean;
}) {
  const locale = useLocale();
  const text = translations[locale];
  const [selectedId, setSelectedId] = useState<string | null>(() => usages[0]?.id ?? null);
  const [creating, setCreating] = useState(() => canCreate && usages.length === 0);
  const [search, setSearch] = useState("");
  const dirty = useRef(false);
  const markDirty = useCallback(() => { dirty.current = true; }, []);
  const handleSaved = useCallback((id?: string) => {
    dirty.current = false;
    if (id) {
      setSelectedId(id);
      setCreating(false);
      setSearch("");
    }
  }, []);
  const handleDeleted = useCallback((id: string) => {
    dirty.current = false;
    setSelectedId((current) => current === id ? usages.find((usage) => usage.id !== id)?.id ?? null : current);
    setCreating(false);
  }, [usages]);

  function navigate(id: string | null, create: boolean) {
    if (creating === create && selectedId === id) return;
    if (dirty.current && !window.confirm(text.trailUsageUnsaved)) return;
    dirty.current = false;
    setSelectedId(id);
    setCreating(create);
  }

  const selected = usages.find((usage) => usage.id === selectedId);
  const query = search.trim().toLocaleLowerCase(locale);
  const filtered = usages.filter((usage) => !query ||
    [usage.en, usage.fr].some((name) => name?.toLocaleLowerCase(locale).includes(query)));

  return <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(17rem,22rem)_minmax(0,1fr)]">
    <aside aria-label={text.trailUsages} className="min-w-0 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <label className="flex flex-col gap-1 text-sm font-medium">{text.trailUsageSearch}
        <input type="search" className={`${input} w-full`} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={text.trailUsageSearchPlaceholder} />
      </label>
      {canCreate && <button type="button" onClick={() => navigate(null, true)} className={`${button} mt-4 w-full`}>{text.trailUsageAdd}</button>}
      <ul className="mt-4 max-h-[60vh] space-y-1 overflow-auto">
        {usages.length === 0 ? <li className="px-3 py-2 text-sm text-stone-600">{text.trailUsageEmpty}</li> :
          filtered.length === 0 ? <li className="px-3 py-2 text-sm text-stone-600">{text.trailUsageNoResults}</li> :
            filtered.map((usage) => {
              const incomplete = languages.some((language) => !usage[language]?.trim());
              const active = !creating && selectedId === usage.id;
              return <li key={usage.id}>
                <button type="button" aria-current={active ? "true" : undefined} onClick={() => navigate(usage.id, false)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-emerald-700 ${active ? "bg-emerald-100 font-semibold text-emerald-950" : "text-stone-700 hover:bg-stone-100"}`}>
                  <UsageIcon usage={usage} />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words">{usage[locale] || usage[locale === "en" ? "fr" : "en"] || "—"}</span>
                    {incomplete && <span className="block text-xs font-medium text-amber-800">{text.trailMissingTranslation}</span>}
                  </span>
                </button>
              </li>;
            })}
      </ul>
    </aside>
    <section aria-label={text.trailUsageDetails} className="min-w-0 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      {creating && canCreate ? <>
        <h2 className="text-lg font-semibold">{text.trailUsageAdd}</h2>
        <UsageOptionForm key="create" tenantId={tenantId} languages={languages} onDirty={markDirty} onSaved={handleSaved} />
      </> : selected ? <>
        <div className="flex items-center gap-3">
          <UsageIcon usage={selected} />
          <h2 className="text-lg font-semibold">{selected[locale] || selected[locale === "en" ? "fr" : "en"] || "—"}</h2>
        </div>
        {languages.some((language) => !selected[language]?.trim()) && <p className="mt-1 text-sm font-medium text-amber-800">{text.reportOptionMissingTranslation}</p>}
        {canUpdate ?
          <UsageOptionForm key={selected.id} tenantId={tenantId} languages={languages} usage={selected} onDirty={markDirty} onSaved={handleSaved}
            deleteAction={canDelete ? <UsageDeleteForm tenantId={tenantId} usage={selected} onDeleted={handleDeleted} /> : undefined} /> :
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            {(["en", "fr"] as const).map((language) => <div key={language}>
              <dt className="text-sm font-medium">{text.name} ({language === "en" ? text.english : text.french})</dt>
              <dd className="mt-1 text-sm text-stone-600">{selected[language] || "—"}</dd>
            </div>)}
          </dl>}
        {!canUpdate && canDelete && <div className="mt-5 flex flex-wrap items-start gap-3"><UsageDeleteForm key={selected.id} tenantId={tenantId} usage={selected} onDeleted={handleDeleted} /></div>}
      </> : <p className="text-stone-600">{usages.length ? text.trailUsageSelectDetails : text.trailUsageEmpty}</p>}
    </section>
  </div>;
}

function AssignmentForm({ tenantId, trailId, languages, usage, assignment, canUpdate }: {
  tenantId: string; trailId: string; languages: Locale[]; usage: Usage; assignment: UsageAssignment; canUpdate: boolean;
}) {
  const locale = useLocale();
  const text = translations[locale];
  const showToast = useToast();
  const [comments, setComments] = useState({ en: assignment.commentEn ?? "", fr: assignment.commentFr ?? "" });
  const [state, action, pending] = useActionState(async (previous: UsageState, data: FormData) => {
    const result = await updateUsageAssignment(previous, data);
    if (result.status === "success") showToast({
      type: "success",
      message: data.get("kind") === "remove" ? text.trailUsageAssignmentRemoved : text.trailUsageAssignmentSaved,
    });
    return result;
  }, initialState);
  return <li>
    <Collapsible title={usage[locale] || usage[locale === "en" ? "fr" : "en"] || "—"} icon={<UsageIcon usage={usage} />}>
    {(assignment.commentEn || assignment.commentFr) && languages.some((language) => !(language === "en" ? assignment.commentEn : assignment.commentFr)?.trim()) &&
      <p className="mt-1 text-sm text-amber-800">{text.trailUsageCommentMissingTranslation}</p>}
    {canUpdate ? <form action={action} className="mt-3 space-y-2">
      <input type="hidden" name="tenantId" value={tenantId} /><input type="hidden" name="trailId" value={trailId} /><input type="hidden" name="usageId" value={usage.id} />
      <div className="grid gap-3 sm:grid-cols-2">
        {(["en", "fr"] as const).map((language) => <div key={language}>
          <label className="flex flex-col gap-1 text-sm font-medium">
            {text.trailUsageComment} ({language === "en" ? text.english : text.french})
            <input type="text" className={input} maxLength={2000} value={comments[language].replace(/[\r\n]+/g, " ")}
              onChange={(event) => setComments((current) => ({ ...current, [language]: event.target.value }))} />
          </label>
          {/* Preserve legacy multiline comments until the field is edited. */}
          <input type="hidden" name={language} value={comments[language]} />
        </div>)}
      </div>
      <div className="flex flex-wrap gap-2"><button className={button} type="submit" name="kind" value="save" disabled={pending}>{text.trailUsageCommentSave}</button>
        <button className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-800 disabled:opacity-60" type="submit" name="kind" value="remove" disabled={pending}>{text.trailUsageRemove}</button></div>
      <Feedback state={state} assignment />
    </form> : <p className="mt-2 text-sm text-stone-600">{(locale === "en" ? assignment.commentEn : assignment.commentFr) || (locale === "en" ? assignment.commentFr : assignment.commentEn)}</p>}
    </Collapsible>
  </li>;
}

function AddAssignment({ tenantId, trailId, usages }: { tenantId: string; trailId: string; usages: Usage[] }) {
  const locale = useLocale();
  const text = translations[locale];
  const showToast = useToast();
  const [selectedId, setSelectedId] = useState("");
  const [state, action, pending] = useActionState(async (previous: UsageState, data: FormData) => {
    const result = await updateUsageAssignment(previous, data);
    if (result.status === "success") {
      setSelectedId("");
      showToast({ type: "success", message: text.trailUsageAssignmentAdded });
    }
    return result;
  }, initialState);
  if (!usages.length) return null;
  const availableSelection = usages.some((usage) => usage.id === selectedId) ? selectedId : "";
  return <form action={action} className="mt-3 flex flex-wrap gap-2">
    <input type="hidden" name="tenantId" value={tenantId} /><input type="hidden" name="trailId" value={trailId} />
    <input type="hidden" name="en" value="" /><input type="hidden" name="fr" value="" />
    <Select aria-label={text.trailUsageSelect} name="usageId" value={availableSelection} onValueChange={setSelectedId}
      className="w-full sm:w-auto sm:min-w-48 sm:flex-1" options={[
        { value: "", label: text.trailUsageSelect },
        ...usages.map((usage) => ({ value: usage.id, label: usage[locale] || usage[locale === "en" ? "fr" : "en"] || "—" })),
      ]} />
    <button type="submit" name="kind" value="add" className={button} disabled={pending || !availableSelection}>{text.trailUsageAdd}</button>
    <Feedback state={state} assignment />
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
