"use client";

import { translations } from "@/src/lib/translations";
import { useLocale } from "@/app/components/shared/locale-provider";
import { ParkOperationsIllustration } from "./park-operations-illustration";

export function ParkLandscape({ variant = "landscape" }: { variant?: "landscape" | "operations" }) {
  const text = translations[useLocale()];

  return (
    <section aria-labelledby="park-landscape-heading" className="overflow-hidden rounded-[2rem] border border-emerald-200 bg-white p-3 shadow-xl shadow-emerald-950/5 sm:p-4">
      <div className="overflow-hidden rounded-[1.4rem] bg-emerald-100">
        {variant === "operations" ? <ParkOperationsIllustration /> :
          <svg aria-hidden="true" data-testid="park-landscape-illustration" viewBox="0 0 640 440" className="block h-auto w-full">
            <path className="fill-emerald-100" d="M0 0h640v440H0z" />
            <circle className="fill-stone-50" cx="493" cy="90" r="40" />
            <path className="fill-emerald-200" d="M0 245 144 106l94 92 81-75 151 122 73-64 97 64v195H0z" />
            <path className="fill-emerald-300" d="M0 258c108-32 187-23 271 0 91 25 182 8 249-10 51-13 91-11 120-3v195H0z" />
            <path className="fill-stone-50" d="M0 286c102-21 181-19 267-4 96 17 170 12 244-1 52-9 96-9 129-5v84H0z" opacity=".8" />
            <path
              className="stroke-emerald-300"
              d="M340 302h91m-125 12h70m91-5h35"
              fill="none"
              strokeLinecap="round"
              strokeWidth="3"
              opacity=".7"
            />
            <path className="fill-emerald-500" d="M0 338c98-27 181-27 267-7 103 24 171 18 245-2 50-13 92-12 128-7v118H0z" />
            <path className="fill-emerald-800" d="M0 397c91-24 170-27 253-10 93 19 173 17 258-5 54-14 95-14 129-9v67H0z" />
            <path
              className="stroke-emerald-200"
              d="M257 440c25-26 52-35 88-47 34-12 51-26 55-42"
              fill="none"
              strokeLinecap="round"
              strokeWidth="5"
            />
            <circle className="fill-emerald-200" cx="345" cy="393" r="5" />
            <circle className="fill-emerald-200" cx="400" cy="351" r="5" />
            <path className="fill-emerald-800" d="m67 341 69-85 68 85z" />
            <path className="fill-emerald-200" d="m136 256 49 85h-49z" />
            <path className="fill-emerald-500" d="m136 291 26 50h-26z" />
            <g className="fill-emerald-800">
              <circle cx="431" cy="293" r="9" />
              <path d="M420 310c0-7 5-11 11-11s11 4 11 11v17h-22z" />
              <path d="m422 323-4 25h7l5-18 5 18h7l-4-25z" />
              <circle cx="465" cy="300" r="8" />
              <path d="M455 315c0-6 4-10 10-10s10 4 10 10v15h-20z" />
              <path d="m457 327-4 22h6l6-16 5 16h6l-4-22z" />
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
