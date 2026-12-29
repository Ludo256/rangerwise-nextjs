"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale } from "@/app/components/shared/locale-provider";
import { translations } from "@/src/lib/translations";
import { SignOutButton } from "./sign-out-button";
import { Select } from "@/app/components/shared/select";
import { invitationHref } from "@/src/lib/invitations";

export function UserPreferencesMenu({ userName }: { userName?: string }) {
  const locale = useLocale();
  const text = translations[locale];

  return (
    <details className="relative min-w-0 max-w-full">
      <summary
        aria-label={userName ? `${text.preferences}: ${userName}` : undefined}
        className="flex max-w-full cursor-pointer list-none items-center gap-2 rounded-lg border border-stone-400 bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 [&::-webkit-details-marker]:hidden"
      >
        <Image src="/icons/circle-user-round.svg" alt="" aria-hidden="true" width={24} height={24} className="h-5 w-5 shrink-0" />
        <span className="min-w-0 max-w-36 truncate sm:max-w-48">{userName ?? text.preferences}</span>
      </summary>
      <div className="absolute right-0 z-20 mt-2 w-64 max-w-[calc(100vw-2.5rem)] rounded-xl border border-stone-200 bg-white p-4 shadow-lg">
        <label
          htmlFor="display-language"
          className="block text-sm font-semibold text-stone-800"
        >
          {text.displayLanguage}
        </label>
        <Select
          id="display-language"
          value={locale}
          disabled
          onValueChange={() => undefined}
          className="mt-2 w-full py-2.5"
          options={[{ value: "en", label: text.english }, { value: "fr", label: text.french }]}
        />
        <p className="mt-2 text-sm text-stone-500">{text.comingSoon}</p>
        <div className="mt-4 space-y-3 border-t border-stone-200 pt-4">
          {userName && <Link href={invitationHref()} className="block text-sm font-semibold text-emerald-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
            {text.pendingInvitations}
          </Link>}
          <SignOutButton returnHome />
        </div>
      </div>
    </details>
  );
}
