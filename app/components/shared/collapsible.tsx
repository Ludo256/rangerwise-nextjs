"use client";

import { useId, useState, type ReactNode } from "react";
import styles from "./collapsible.module.css";

export function Collapsible({ title, icon, children }: {
  title: string; icon?: ReactNode; children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();

  return <div className="overflow-hidden rounded-xl border border-stone-200">
    <button type="button" aria-expanded={expanded} aria-controls={contentId} onClick={() => setExpanded((current) => !current)}
      className="flex w-full items-center gap-3 p-3 text-left hover:bg-stone-50">
      {icon}
      <span className="min-w-0 flex-1 break-words font-medium">{title}</span>
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8"
        className={`${styles.chevron} h-4 w-4 shrink-0 text-stone-500`} data-expanded={expanded}>
        <path d="m5 7.5 5 5 5-5" />
      </svg>
    </button>
    <div id={contentId} className={styles.content} data-expanded={expanded} aria-hidden={!expanded} inert={!expanded}>
      <div className="min-h-0 overflow-hidden">
        <div className="border-t border-stone-200 p-3">{children}</div>
      </div>
    </div>
  </div>;
}
