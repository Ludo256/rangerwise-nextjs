"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getCurrentUser, type CurrentUser } from "@/app/actions/auth";
import { useLocale } from "@/app/components/shared/locale-provider";
import { translations } from "@/src/lib/translations";

export function AccountStatus() {
  const [session, setSession] = useState<CurrentUser | null>(null);
  const [isPending, setIsPending] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const text = translations[useLocale()];

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((user) => {
        if (active) setSession(user);
      })
      .catch(() => {
        if (active) setHasError(true);
      })
      .finally(() => {
        if (active) setIsPending(false);
      });
    return () => { active = false; };
  }, [attempt]);

  return (
    <div className="mt-8" aria-live="polite">
      {isPending ? (
        <p className="text-sm text-stone-600">{text.checkingSession}</p>
      ) : hasError ? (
        <div>
          <p className="text-sm text-red-800">{text.sessionError}</p>
          <button type="button" onClick={() => { setIsPending(true); setHasError(false); setAttempt((value) => value + 1); }} className="mt-3 font-semibold text-emerald-800 underline underline-offset-4">{text.tryAgain}</button>
        </div>
      ) : session ? (
        <div>
          <p className="text-stone-700">{text.signedInAs} <span className="font-semibold">{session.name || session.email}</span>.</p>
          <Link href="/dashboard" className="mt-4 inline-flex rounded-lg bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">{text.openDashboard}</Link>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Link href="/login" className="rounded-lg bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">{text.signIn}</Link>
          <Link href="/signup" className="rounded-lg border border-stone-400 bg-white px-5 py-3 text-sm font-semibold text-stone-800 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">{text.createAccount}</Link>
        </div>
      )}
    </div>
  );
}