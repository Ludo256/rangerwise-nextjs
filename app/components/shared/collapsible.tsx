"use client";

import Image from "next/image";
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
      <Image src="/icons/chevron-down.svg" alt="" aria-hidden="true" width={20} height={20}
        className={`${styles.chevron} h-4 w-4 shrink-0`} data-expanded={expanded} />
    </button>
    <div id={contentId} className={styles.content} data-expanded={expanded} aria-hidden={!expanded} inert={!expanded}>
      <div className="min-h-0 overflow-hidden">
        <div className="border-t border-stone-200 p-3">{children}</div>
      </div>
    </div>
  </div>;
}
