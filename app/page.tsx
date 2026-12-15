"use client";

import { AccountStatus } from "@/app/components/auth/account-status";
import { useLocale } from "@/app/components/shared/locale-provider";
import { translations } from "@/src/lib/translations";
import { Brand } from "@/app/components/shared/brand";
import { ParkLandscape } from "@/app/components/shared/illustrations/park-landscape";

export default function Home() {
  const text = translations[useLocale()];

  return (
    <main className="relative flex flex-1 items-center bg-stone-50 px-6 py-24 text-stone-900 sm:px-10">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 lg:grid-cols-2 lg:gap-20">
        <div className="max-w-xl">
          <Brand />
          <p className="mt-12 text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">
            {text.homeEyebrow}
          </p>
          <h1 className="mt-4 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl xl:text-6xl">
            {text.homeTitle}
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-stone-600">
            {text.homeDescription}
          </p>
          <AccountStatus />
        </div>
        <ParkLandscape />
      </div>
    </main>
  );
}
