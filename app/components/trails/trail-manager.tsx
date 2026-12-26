"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { deleteTrailItem, saveTrailItem } from "@/app/actions/trail-management";
import { Modal } from "@/app/components/shared/modal";
import { useLocale } from "@/app/components/shared/locale-provider";
import { translations } from "@/src/lib/translations";
import type { ManagedItem, MutationResult, TrailSection } from "@/src/lib/trail-management";

const button = "rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60";
const secondary = "rounded-lg border border-stone-400 px-3 py-2 text-sm font-medium hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60";
const input = "w-full rounded-lg border border-stone-400 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

export function TrailManager({ organizationId, section, items, requiredLocales, totalCount, nextHref, firstHref }: {
  organizationId: string;
  section: TrailSection;
  items: ManagedItem[];
  requiredLocales: string[];
  totalCount: number | null;
  nextHref: string | null;
  firstHref: string | null;
}) {
  const text = translations[useLocale()];
  const [editing, setEditing] = useState<ManagedItem | "new" | null>(null);
  const [deleting, setDeleting] = useState<ManagedItem | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);
  const [pending, startTransition] = useTransition();
  const title = { trails: text.trails, activities: text.manageActivities, statuses: text.manageStatuses, tags: text.manageTags }[section];
  const proposalErrors = {
    unauthenticated: text.manageSessionExpired,
    forbidden: text.manageForbidden,
    conflict: text.manageConflict,
    invalid: text.manageInvalid,
    failed: text.manageError,
  };
  const initialNames = editing && editing !== "new" ? editing.name : {};
  const isDirty = editing !== null && JSON.stringify(names) !== JSON.stringify(initialNames);

  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  function canLeave() {
    return !isDirty || window.confirm(text.manageUnsaved);
  }

  function openEditor(item: ManagedItem | "new") {
    if (pending || (item !== "new" && editing !== "new" && editing?.id === item.id) || !canLeave()) return;
    setEditing(item);
    setNames(item === "new" ? {} : item.name);
    setMessage("");
  }

  function finish(result: MutationResult) {
    if (result.status === "submitted") {
      setEditing(null);
      setDeleting(null);
      setMessage(text.manageSubmitted);
      setMessageIsError(false);
    } else {
      setMessage(proposalErrors[result.status]);
      setMessageIsError(true);
    }
  }

  return (
    <div className="mt-6">
      <p className="max-w-2xl text-sm text-stone-600">{text.manageProposalHint}</p>
      {message && !deleting && <p role={messageIsError ? "alert" : "status"} className={`mt-4 text-sm ${messageIsError ? "text-red-800" : "text-stone-800"}`}>{message}</p>}
      <div className="mt-5 grid items-start gap-6 md:grid-cols-[minmax(14rem,0.8fr)_minmax(0,1.5fr)] md:gap-8">
        <section aria-labelledby="items-heading" className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="items-heading" className="text-lg font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-stone-600">{totalCount === null ? text.manageCountUnavailable : text.manageItemCount.replace("{count}", String(totalCount))}</p>
            </div>
            <button type="button" disabled={pending} className={button} onClick={() => openEditor("new")}>{text.manageAdd}</button>
          </div>
          {items.length ? (
            <ul className="mt-4 divide-y divide-stone-200 border-y border-stone-200">
              {items.map((item) => (
                <li key={item.id}>
                  <button type="button" disabled={pending} aria-pressed={editing !== null && editing !== "new" && editing.id === item.id}
                    className={`w-full rounded-md px-3 py-3 text-left text-sm font-medium break-words focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60 ${editing !== null && editing !== "new" && editing.id === item.id ? "bg-emerald-100 text-emerald-950" : "text-stone-800 hover:bg-stone-100"}`}
                    onClick={() => openEditor(item)}>{item.name[requiredLocales[0]] ?? Object.values(item.name)[0] ?? item.id}</button>
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 text-sm text-stone-600">{text.manageEmpty}</p>}
          {(firstHref || nextHref) && <nav aria-label={text.manageListPages} className="mt-4 flex flex-wrap gap-4 text-sm font-medium text-emerald-800 underline">
            {firstHref && <Link href={firstHref} onClick={(event) => { if (pending || !canLeave()) event.preventDefault(); }}>{text.manageFirstPage}</Link>}
            {nextHref && <Link href={nextHref} onClick={(event) => { if (pending || !canLeave()) event.preventDefault(); }}>{text.next}</Link>}
          </nav>}
        </section>
        <section aria-labelledby="item-editor-heading" className="min-w-0 rounded-xl border border-stone-200 bg-white p-5 sm:p-6">
          <h2 id="item-editor-heading" className="text-lg font-semibold">{editing === "new" ? text.manageNewItem : editing ? text.manageEditItem : text.manageDetails}</h2>
          {editing === null ? <p className="mt-2 text-sm text-stone-600">{text.manageSelectItem}</p> : <>
        {editing !== "new" && <p className="mt-1 break-words text-sm text-stone-600">{editing.name[requiredLocales[0]] ?? Object.values(editing.name)[0] ?? editing.id}</p>}
        <form className="mt-5 space-y-4" onSubmit={(event) => {
          event.preventDefault();
          setMessage("");
          const item = editing === "new" ? undefined : { id: editing.id, revisionId: editing.revisionId };
          startTransition(async () => finish(await saveTrailItem({ organizationId, section, item, names })));
        }}>
          {requiredLocales.map((locale) => <label key={locale} className="block text-sm font-medium">{text.name} ({locale})
            <input className={`${input} mt-1`} value={names[locale] ?? ""} onChange={(event) => setNames({ ...names, [locale]: event.target.value })} disabled={pending} required maxLength={200} />
          </label>)}
          <div className="flex flex-wrap gap-2">
            <button disabled={pending} className={button}>{pending ? text.manageSubmitting : editing === "new" ? text.manageProposeAdd : text.manageProposeUpdate}</button>
            {editing !== "new" && <button type="button" disabled={pending} className={secondary} onClick={() => { setMessage(""); setDeleting(editing); }}>{text.manageProposeDelete}</button>}
            <button type="button" disabled={pending} className={secondary} onClick={() => { if (canLeave()) { setEditing(null); setMessage(""); } }}>{text.cancel}</button>
          </div>
        </form>
          </>}
        </section>
      </div>
      <Modal open={deleting !== null} onClose={() => setDeleting(null)} title={text.manageProposeDelete} closeLabel={text.close} closeDisabled={pending}>
        <p className="text-sm font-semibold">{deleting && (deleting.name[requiredLocales[0]] ?? Object.values(deleting.name)[0])}</p>
        <p className="mt-2 text-sm text-stone-600">{text.manageDeleteConfirm}</p>
        {message && <p role="alert" className="mt-3 text-sm text-red-800">{message}</p>}
        <div className="mt-5 flex gap-2"><button type="button" disabled={pending} className={button} onClick={() => deleting && startTransition(async () => finish(await deleteTrailItem(organizationId, section, { id: deleting.id, revisionId: deleting.revisionId })))}>{pending ? text.manageSubmitting : text.manageProposeDelete}</button><button type="button" disabled={pending} className={secondary} onClick={() => setDeleting(null)}>{text.cancel}</button></div>
      </Modal>
    </div>
  );
}
