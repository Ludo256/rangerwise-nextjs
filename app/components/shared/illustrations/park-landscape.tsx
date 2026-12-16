"use client";

import Image from "next/image";
import { translations } from "@/src/lib/translations";
import { useLocale } from "@/app/components/shared/locale-provider";

export function ParkLandscape({ variant = "landscape" }: { variant?: "landscape" | "operations" }) {
  const text = translations[useLocale()];

  return (
    <section aria-labelledby="park-landscape-heading" className="overflow-hidden rounded-[2rem] border border-emerald-200 bg-white p-3 shadow-xl shadow-emerald-950/5 sm:p-4">
      <div className="overflow-hidden rounded-[1.4rem] bg-emerald-100">
        <Image
          src={variant === "operations" ? "/illustrations/park-operations.svg" : "/illustrations/park-landscape.svg"}
          alt=""
          aria-hidden="true"
          data-testid={variant === "operations" ? "park-operations-illustration" : "park-landscape-illustration"}
          width={640}
          height={440}
          className="block h-auto w-full"
        />
      </div>
      <div className="px-3 pb-4 pt-6 sm:px-5 sm:pb-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-800">
          {variant === "operations" ? text.authIllustrationLabel : text.homeIllustrationLabel}
        </p>
        <h2 id="park-landscape-heading" className="mt-2 text-2xl font-semibold leading-snug tracking-tight text-stone-900">
          {text.homeIllustrationCaption}
        </h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-stone-600">
          {variant === "operations" ? text.authIllustrationDescription : text.homeIllustrationDescription}
        </p>
      </div>
    </section>
  );
}
