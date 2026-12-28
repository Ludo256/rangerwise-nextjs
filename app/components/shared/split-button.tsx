"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocale } from "@/app/components/shared/locale-provider";
import { translations, type Locale } from "@/src/lib/translations";

export type SplitButtonChoice = "primary" | "alternative";

const base = "px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-60 aria-disabled:opacity-60";
const variants = {
  primary: { main: "bg-emerald-800 text-white hover:bg-emerald-900", divider: "border-l border-emerald-600" },
  danger: { main: "border border-red-800 bg-white text-red-800 hover:bg-red-50", divider: "border-l-0" },
};

type SplitButtonProps = {
  label: string;
  /** Renders a dropdown offering this second action; omit for a plain button. */
  alternativeLabel?: string;
  menuLabel: string;
  variant?: keyof typeof variants;
  type?: "button" | "submit";
  disabled?: boolean;
  onSelect?: (choice: SplitButtonChoice) => void;
};

/** Reads which split-button action submitted a form. Implicit submission counts as the primary action. */
export function submittedChoice(event: FormEvent<HTMLFormElement>): SplitButtonChoice {
  const submitter = (event.nativeEvent as SubmitEvent).submitter;
  return submitter instanceof HTMLButtonElement && submitter.value === "alternative" ? "alternative" : "primary";
}

export function SplitButton({ label, alternativeLabel, menuLabel, variant = "primary", type = "button", disabled, onSelect }: SplitButtonProps) {
  const menu = useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = useState(false);
  const style = variants[variant];

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (menu.current && !menu.current.contains(event.target as Node)) menu.current.open = false;
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  useEffect(() => {
    if (disabled && menu.current) menu.current.open = false;
  }, [disabled]);

  const choose = (choice: SplitButtonChoice) => {
    if (menu.current) menu.current.open = false;
    onSelect?.(choice);
  };

  if (!alternativeLabel) {
    return <button type={type} value="primary" disabled={disabled} className={`${base} rounded-lg ${style.main}`}
      onClick={() => choose("primary")}>{label}</button>;
  }

  return (
    <div className="inline-flex">
      <button type={type} value="primary" disabled={disabled} className={`${base} rounded-l-lg ${style.main}`}
        onClick={() => choose("primary")}>{label}</button>
      <details ref={menu} className="relative" onToggle={(event) => setOpen(event.currentTarget.open)} onKeyDown={(event) => {
        if (event.key === "Escape" && event.currentTarget.open) {
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}>
        <summary aria-label={menuLabel} aria-disabled={disabled}
          className={`${base} ${style.main} ${style.divider} flex h-full cursor-pointer list-none items-center rounded-r-lg [&::-webkit-details-marker]:hidden`}
          onClick={(event) => { if (disabled) event.preventDefault(); }}>
          <span aria-hidden="true">▾</span>
        </summary>
        <div className="absolute right-0 z-10 mt-1 w-max max-w-64 rounded-lg border border-stone-200 bg-white p-1 shadow-lg">
          <button type={type} value="alternative" disabled={disabled}
            className={`${base} w-full rounded-lg text-left text-stone-900 hover:bg-emerald-50`}
            onClick={() => choose("alternative")}>{alternativeLabel}</button>
        </div>
      </details>
    </div>
  );
}

export type ReviewOperation = "create" | "update" | "delete";

type ReviewActionButtonProps = Omit<SplitButtonProps, "label" | "alternativeLabel" | "menuLabel" | "onSelect"> & {
  operation: ReviewOperation;
  /** Whether the user can approve their own change for this operation. */
  canApprove: boolean;
  /** Called with `true` when the change should be published immediately, `false` when it should be sent for review. */
  onChoose?: (publish: boolean) => void;
};

/** Whether a form submitted by a {@link ReviewActionButton} asked to publish immediately. */
export function submittedPublish(event: FormEvent<HTMLFormElement>, canApprove: boolean) {
  return canApprove && submittedChoice(event) === "primary";
}

/**
 * Standard action for changes that go through review: users who can approve get the direct
 * action (Create, Save changes, Delete) with the review request in a dropdown; others only
 * get the review request.
 */
export function ReviewActionButton({ operation, canApprove, onChoose, ...props }: ReviewActionButtonProps) {
  const locale = useLocale();
  const review = reviewActionLabel(locale, operation, false);
  return <SplitButton {...props} label={canApprove ? reviewActionLabel(locale, operation, true) : review}
    alternativeLabel={canApprove ? review : undefined} menuLabel={translations[locale].actionMoreOptions}
    onSelect={(choice) => onChoose?.(canApprove && choice === "primary")} />;
}

/** Label of the action a {@link ReviewActionButton} choice performs, e.g. for confirmation dialogs. */
export function reviewActionLabel(locale: Locale, operation: ReviewOperation, publish: boolean) {
  const text = translations[locale];
  if (!publish) return operation === "delete" ? text.actionRequestDeletion : text.actionSendForReview;
  return { create: text.actionCreate, update: text.actionSaveChanges, delete: text.actionDelete }[operation];
}
