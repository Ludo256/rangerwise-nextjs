import type { Metadata } from "next";
import { Brand } from "@/app/components/shared/brand";
import { translations } from "@/src/lib/translations";

export const metadata: Metadata = { title: "Trail conditions | RangerWise" };

export default function PublicTrailPage() {
  const text = translations.en;
  return (
    <main className="min-h-screen bg-stone-50 px-5 py-12 text-stone-900">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6"><Brand /></div>
        <article className="rounded-xl border border-stone-200 bg-white p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">{text.trailConditionReports}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{text.trails}</h1>
          <p className="mt-5 text-stone-600">{text.trailConditionReportsDescription}</p>
          <p className="mt-4 text-sm text-stone-500">{text.comingSoon}</p>
        </article>
      </div>
    </main>
  );
}