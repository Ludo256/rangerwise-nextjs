"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale } from "@/app/components/shared/locale-provider";
import { translations } from "@/src/lib/translations";
import { SignOutButton } from "./sign-out-button";
import { Select } from "@/app/components/shared/select";
import { invitationHref } from "@/src/lib/invitations";

export function UserPreferencesMenu({ userName, variant = "default", collapsed = false }: { userName?: string; variant?: "default" | "sidebar"; collapsed?: boolean }) {
  const locale = useLocale();
  const text = translations[locale];
  const inSidebar = variant === "sidebar";

  return (
    <details className={`relative min-w-0 max-w-full ${inSidebar ? "sidenav-user" : ""}`}>
      <summary
        aria-label={userName ? `${text.preferences}: ${userName}` : inSidebar ? text.preferences : undefined}
        className={`flex max-w-full cursor-pointer list-none items-center gap-2 rounded-lg text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden ${inSidebar ? `w-full text-emerald-50 hover:bg-white/10 focus-visible:outline-emerald-200 ${collapsed ? "justify-center px-2 py-2" : "px-3 py-2"}` : "border border-stone-400 bg-white px-4 py-2.5 text-stone-800 hover:bg-emerald-50 focus-visible:outline-emerald-700"}`}
      >
        {inSidebar ? (
          <span
            aria-hidden="true"
            className="module-icon h-5 w-5 shrink-0 text-emerald-100"
            style={{ maskImage: "url(/icons/circle-user-round.svg)", WebkitMaskImage: "url(/icons/circle-user-round.svg)" }}
          />
        ) : (
          <Image src="/icons/circle-user-round.svg" alt="" aria-hidden="true" width={24} height={24} className="h-5 w-5 shrink-0" />
        )}
        <span className={`sidenav-user-name min-w-0 max-w-36 truncate sm:max-w-48 ${collapsed ? "hidden" : ""}`}>{userName ?? text.preferences}</span>
      </summary>
      <div className={`absolute z-40 w-64 max-w-[calc(100vw-2.5rem)] rounded-xl border border-stone-200 bg-white p-4 text-stone-900 shadow-lg ${inSidebar ? "bottom-full left-0 mb-2 sm:bottom-0 sm:left-full sm:mb-0 sm:ml-3" : "right-0 mt-2"}`}>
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
