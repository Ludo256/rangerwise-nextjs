"use client";

import { useActionState, useCallback, useId, useRef, useState } from "react";
import { updateTrail } from "@/app/actions/trails/trails";
import { useLocale } from "@/app/components/shared/locale-provider";
import { Select } from "@/app/components/shared/select";
import { translations, type Locale } from "@/src/lib/translations";
import type { Trail, TrailActionState } from "@/src/services/trails/trails";
import type { TrailDifficulty } from "@/src/db/schema/trails/trails";
import type { Usage, UsageAssignment } from "@/src/services/trails/trail-usages";
import { TrailUsageAssignments } from "./trail-usages";
import { useToast } from "@/app/components/shared/toast";

const initialState: TrailActionState = { status: "idle" };
const inputClass = "rounded-lg border border-stone-400 bg-white px-3 py-2 text-sm text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";
const buttonClass = "rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60";
const difficulties: TrailDifficulty[] = ["easy", "moderate", "hard", "very_hard", "extreme"];

function trailName(trail: Trail, locale: Locale) {
  return trail[locale] || trail[locale === "en" ? "fr" : "en"] || "—";
}

function DifficultySymbol({ difficulty }: { difficulty: TrailDifficulty }) {
  return <svg aria-hidden="true" viewBox="0 0 42 18" className="inline-block h-5 w-12 align-middle">
    {difficulty === "easy" ? <circle cx="9" cy="9" r="7" fill="#15803d" /> :
      difficulty === "moderate" ? <rect x="2" y="2" width="14" height="14" fill="#1d4ed8" /> :
        Array.from({ length: difficulty === "hard" ? 1 : difficulty === "very_hard" ? 2 : 3 }, (_, i) =>
          <path key={i} d={`M${7 + i * 13} 1 L${13 + i * 13} 9 L${7 + i * 13} 17 L${1 + i * 13} 9 Z`} fill="#171717" />)}
  </svg>;
}

function Feedback({ state }: { state: TrailActionState }) {
  const text = translations[useLocale()];
  const messages = { idle: "", success: text.trailSaved, invalid: text.trailInvalid, forbidden: text.trailForbidden, conflict: text.trailConflict, error: text.trailError };
  if (state.status === "idle" || state.status === "success") return null;
  return <p role="alert" className="mt-3 text-sm text-red-800">{messages[state.status]}</p>;
}

function TrailForm({ tenantId, languages, trails, trail, canDelete, onDirty, onSaved }: {
  tenantId: string; languages: Locale[]; trails: Trail[]; trail?: Trail;
  canDelete?: boolean; onDirty: () => void; onSaved: (trailId?: string) => void;
}) {
  const locale = useLocale();
  const text = translations[locale];
  const [values, setValues] = useState({
    en: trail?.en ?? "", fr: trail?.fr ?? "", parentId: trail?.parentId ?? "",
    difficulty: trail?.difficulty ?? "easy", dogsAllowed: trail?.dogsAllowed ? "yes" : "no",
    isPublic: trail?.isPublic ? "yes" : "no",
  });
  const formId = useId();
  const showToast = useToast();
  const [state, action, pending] = useActionState(async (previous: TrailActionState, data: FormData) => {
    const result = await updateTrail(previous, data);
    if (result.status === "success") {
      showToast({ type: "success", message: text.trailSaved });
      onSaved(result.trailId);
    }
    return result;
  }, initialState);
  function setField(field: keyof typeof values, value: string) {
    onDirty();
    setValues((current) => ({ ...current, [field]: value }));
  }
  const excludedParents = new Set<string>();
  if (trail) {
    excludedParents.add(trail.id);
    let changed = true;
    while (changed) {
      changed = false;
      for (const candidate of trails) {
        if (candidate.parentId && excludedParents.has(candidate.parentId) && !excludedParents.has(candidate.id)) {
          excludedParents.add(candidate.id);
          changed = true;
        }
      }
    }
  }
  return <>
  <form id={formId} action={action} className="mt-4 space-y-4">
    <input type="hidden" name="kind" value="save" />
    <input type="hidden" name="tenantId" value={tenantId} />
    <input type="hidden" name="id" value={trail?.id ?? ""} />
    <div className="grid gap-4 sm:grid-cols-2">
      {(["en", "fr"] as const).map((language) => <label key={language} className="flex flex-col gap-1 text-sm font-medium">
        {text.name} ({language === "en" ? text.english : text.french}) {languages.includes(language) && `— ${text.trailRequired}`}
        <input className={inputClass} name={language} value={values[language]} onChange={(event) => setField(language, event.target.value)} maxLength={120} required={languages.includes(language)} />
      </label>)}
      <label className="flex flex-col gap-1 text-sm font-medium">{text.trailParent}
        <Select name="parentId" value={values.parentId} onValueChange={(value) => setField("parentId", value)} options={[
          { value: "", label: text.trailNoParent },
          ...trails.filter((item) => !excludedParents.has(item.id)).map((item) => ({ value: item.id, label: trailName(item, locale) })),
        ]} />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">{text.trailDifficulty}
        <Select name="difficulty" value={values.difficulty} onValueChange={(value) => setField("difficulty", value)} options={difficulties.map((difficulty) => ({ value: difficulty, label: text[difficulty] }))} />
      </label>
      {(["dogsAllowed"] as const).map((field) => <label key={field} className="flex flex-col gap-1 text-sm font-medium">{text[field]}
        <Select name={field} value={values[field]} onValueChange={(value) => setField(field, value)} options={[{ value: "no", label: text.no }, { value: "yes", label: text.yes }]} />
      </label>)}
      <label className="flex flex-col gap-1 text-sm font-medium">{text.trailVisibility}
        <Select name="isPublic" value={values.isPublic} onValueChange={(value) => setField("isPublic", value)} options={[{ value: "no", label: text.trailPrivate }, { value: "yes", label: text.trailPublic }]} />
      </label>
    </div>
    <Feedback state={state} />
  </form>
  <div className="mt-5 flex flex-wrap items-start gap-3">
    <button form={formId} type="submit" className={buttonClass} disabled={pending}>{pending ? text.saving : text.trailSave}</button>
    {trail && canDelete && <ArchiveTrailForm tenantId={tenantId} trail={trail} />}
  </div>
  </>;
}

function ArchiveTrailForm({ tenantId, trail }: { tenantId: string; trail: Trail }) {
  const text = translations[useLocale()];
  const showToast = useToast();
  const [state, action, pending] = useActionState(async (previous: TrailActionState, data: FormData) => {
    const result = await updateTrail(previous, data);
    if (result.status === "success") showToast({ type: "success", message: text.trailArchived });
    return result;
  }, initialState);
  return <form action={action} onSubmit={(event) => { if (!window.confirm(text.trailArchiveConfirm)) event.preventDefault(); }}>
    <input type="hidden" name="kind" value="archive" />
    <input type="hidden" name="tenantId" value={tenantId} />
    <input type="hidden" name="id" value={trail.id} />
    <button type="submit" className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-800 hover:bg-red-50 disabled:opacity-60" disabled={pending}>{pending ? text.saving : text.trailArchive}</button>
    <Feedback state={state} />
  </form>;
}

export function TrailModule({ tenantId, languages, trails, usages, assignments, canCreate, canUpdate, canDelete }: { tenantId: string; languages: Locale[]; trails: Trail[]; usages: Usage[]; assignments: UsageAssignment[]; canCreate: boolean; canUpdate: boolean; canDelete: boolean }) {
  const locale = useLocale();
  const text = translations[locale];
  const [selectedId, setSelectedId] = useState<string | null>(() => (trails.find((trail) => !trail.parentId) ?? trails[0])?.id ?? null);
  const [creating, setCreating] = useState(() => canCreate && trails.length === 0);
  const [search, setSearch] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const dirty = useRef(false);
  const markDirty = useCallback(() => { dirty.current = true; }, []);
  const handleSaved = useCallback((trailId?: string) => {
    dirty.current = false;
    if (trailId) {
      setSelectedId(trailId);
      setCreating(false);
      setSearch("");
      setCollapsed(new Set());
    }
  }, []);

  function navigate(id: string | null, create: boolean) {
    if (creating === create && selectedId === id) return;
    if (dirty.current && !window.confirm(text.trailUnsaved)) return;
    dirty.current = false;
    setSelectedId(id);
    setCreating(create);
  }

  const selected = trails.find((trail) => trail.id === selectedId);
  const byId = new Map(trails.map((trail) => [trail.id, trail]));
  const selectedParent = selected?.parentId ? byId.get(selected.parentId) : undefined;
  const children = new Map<string | null, Trail[]>();
  const query = search.trim().toLocaleLowerCase(locale);
  const included = new Set<string>();
  for (const trail of trails) {
    if (query && ![trail.en, trail.fr].some((name) => name?.toLocaleLowerCase(locale).includes(query))) continue;
    let current: Trail | undefined = trail;
    while (current && !included.has(current.id)) {
      included.add(current.id);
      current = current.parentId ? byId.get(current.parentId) : undefined;
    }
  }
  for (const trail of trails) {
    if (!included.has(trail.id)) continue;
    const parentId = trail.parentId && byId.has(trail.parentId) ? trail.parentId : null;
    const siblings = children.get(parentId) ?? [];
    siblings.push(trail);
    children.set(parentId, siblings);
  }
  for (const siblings of children.values()) siblings.sort((a, b) => trailName(a, locale).localeCompare(trailName(b, locale), locale));

  function renderBranch(parentId: string | null) {
    const siblings = children.get(parentId);
    if (!siblings?.length) return null;
    return <ul className={parentId ? "ml-4 border-l border-stone-200 pl-2" : "space-y-1"}>
      {siblings.map((trail) => {
        const hasChildren = !!children.get(trail.id)?.length;
        const expanded = !!query || !collapsed.has(trail.id);
        const incomplete = languages.some((language) => !trail[language]?.trim());
        return <li key={trail.id}>
          <div className="flex items-start gap-1">
            {hasChildren ? <button type="button" aria-expanded={expanded}
              aria-label={`${expanded ? text.trailCollapse : text.trailExpand}: ${trailName(trail, locale)}`}
              disabled={!!query}
              onClick={() => setCollapsed((current) => {
                const next = new Set(current);
                if (next.has(trail.id)) next.delete(trail.id); else next.add(trail.id);
                return next;
              })}
              className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 disabled:opacity-50">
              <span aria-hidden="true">{expanded ? "−" : "+"}</span>
            </button> : <span className="w-8 shrink-0" />}
            <button type="button" aria-current={!creating && selectedId === trail.id ? "true" : undefined}
              onClick={() => navigate(trail.id, false)}
              className={`min-w-0 flex-1 rounded-lg px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-emerald-700 ${!creating && selectedId === trail.id ? "bg-emerald-100 font-semibold text-emerald-950" : "text-stone-700 hover:bg-stone-100"}`}>
              <span className="block break-words">{trailName(trail, locale)}</span>
              {incomplete && <span className="block text-xs font-medium text-amber-800">{text.trailMissingTranslation}</span>}
            </button>
          </div>
          {expanded && renderBranch(trail.id)}
        </li>;
      })}
    </ul>;
  }

  return <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(17rem,22rem)_minmax(0,1fr)]">
    <aside aria-label={text.trailTree} className="min-w-0 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <label className="flex flex-col gap-1 text-sm font-medium">{text.trailSearch}
        <input type="search" className={inputClass} value={search} onChange={(event) => setSearch(event.target.value)} placeholder={text.trailSearchPlaceholder} />
      </label>
      {canCreate && <button type="button" onClick={() => navigate(null, true)} className={`${buttonClass} mt-4 w-full`}>{text.trailCreate}</button>}
      <div className="mt-4 max-h-[60vh] overflow-auto">
        {trails.length === 0 ? <p className="text-sm text-stone-600">{text.trailEmpty}</p> :
          included.size === 0 ? <p className="text-sm text-stone-600">{text.trailNoResults}</p> : renderBranch(null)}
      </div>
    </aside>
    <section aria-label={text.trailDetails} className="min-w-0 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      {creating && canCreate ? <>
        <h4 className="text-lg font-semibold">{text.trailCreate}</h4>
        <TrailForm key="create" tenantId={tenantId} languages={languages} trails={trails} onDirty={markDirty} onSaved={handleSaved} />
      </> : selected ? <>
        <h4 className="text-lg font-semibold">{trailName(selected, locale)}</h4>
        {languages.some((language) => !selected[language]?.trim()) && <p className="mt-1 text-sm font-medium text-amber-800">{text.trailMissingTranslation}</p>}
        {canUpdate ? <TrailForm key={`form-${selected.id}`} tenantId={tenantId} languages={languages} trails={trails} trail={selected} canDelete={canDelete} onDirty={markDirty} onSaved={handleSaved} /> : <>
          <p className="mt-2 text-sm text-stone-600">{text.trailParent}: {selectedParent ? trailName(selectedParent, locale) : text.trailNoParent}</p>
          <p className="mt-2 text-sm"><DifficultySymbol difficulty={selected.difficulty} /> {text[selected.difficulty]}</p>
          <p className="mt-2 text-sm text-stone-600">{text.dogsAllowed}: {selected.dogsAllowed ? text.yes : text.no} · {selected.isPublic ? text.trailPublic : text.trailPrivate}</p>
          {canDelete && <div className="mt-5 flex flex-wrap items-start gap-3"><ArchiveTrailForm tenantId={tenantId} trail={selected} /></div>}
        </>}
        <TrailUsageAssignments key={`usages-${selected.id}`} tenantId={tenantId} trailId={selected.id} languages={languages} usages={usages} assignments={assignments} canUpdate={canUpdate} />
      </> : <p className="text-stone-600">{trails.length ? text.trailSelect : text.trailEmpty}</p>}
    </section>
  </div>;
}
