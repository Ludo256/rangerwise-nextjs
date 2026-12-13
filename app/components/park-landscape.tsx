"use client";

import { translations } from "@/src/lib/translations";
import { useLocale } from "./locale-provider";
import { ParkOperationsIllustration } from "./park-operations-illustration";

export function ParkLandscape({ variant = "landscape" }: { variant?: "landscape" | "operations" }) {
  const text = translations[useLocale()];

  return (
    <section aria-labelledby="park-landscape-heading" className="overflow-hidden rounded-[2rem] border border-emerald-200 bg-white p-3 shadow-xl shadow-emerald-950/5 sm:p-4">
      <div className="overflow-hidden rounded-[1.4rem] bg-emerald-100">
        {variant === "operations" ? <ParkOperationsIllustration /> :
          <svg aria-hidden="true" viewBox="0 0 640 440" className="block h-auto w-full">
          <path className="fill-emerald-100" d="M0 0h640v440H0z" />
          <circle className="fill-stone-50" cx="479" cy="106" r="44" />
          <path className="fill-emerald-200" d="M0 238C91 169 156 156 243 194c78 34 134 26 204-16 68-40 127-47 193-19v281H0z" />
          <path className="fill-emerald-300" d="M0 274c86-59 156-65 240-33 86 33 148 15 219-18 71-32 133-30 181-9v226H0z" />
          <path className="fill-emerald-500" d="M0 319c87-32 160-40 241-10 73 27 143 17 216-17 63-29 124-31 183-11v159H0z" />
          <path className="fill-emerald-800" d="M0 360c82-23 151-27 228-1 75 25 139 24 212-5 72-29 140-27 200-8v94H0z" />
          <path d="M338 440c-16-30-13-52 15-71 28-19 49-30 44-50-4-16-22-25-49-33" className="stroke-emerald-200" fill="none" strokeLinecap="round" strokeWidth="5" />
          <circle className="fill-emerald-200" cx="348" cy="286" r="6" />
          <circle className="fill-emerald-200" cx="397" cy="319" r="5" />
          <circle className="fill-emerald-200" cx="352" cy="370" r="5" />
          <g className="fill-emerald-800">
            <path d="m76 290 19-40 19 40h-10l13 22H73l13-22z" />
            <path d="M92 308h6v21h-6z" />
            <path d="m126 305 13-29 14 29h-7l10 17h-34l10-17z" />
            <path d="M137 319h5v15h-5z" />
            <path d="m538 276 16-34 16 34h-8l11 20h-38l11-20z" />
            <path d="M552 293h5v20h-5z" />
          </g>
          <g className="stroke-emerald-800" fill="none" strokeLinecap="round" strokeWidth="2" opacity=".5">
            <path d="M112 103c6-5 12-5 18 0m0 0c6-5 12-5 18 0" />
            <path d="M159 124c4-3 8-3 12 0m0 0c4-3 8-3 12 0" />
          </g>
        </svg>}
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
