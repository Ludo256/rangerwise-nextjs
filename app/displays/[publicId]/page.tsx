import type { Metadata } from "next";
import { Brand } from "@/app/components/shared/brand";
import { translations } from "@/src/lib/translations";

export const metadata: Metadata = { title: "Display | RangerWise" };

export default function PublicDisplayPage() {
  const text = translations.en;
  return (
    <main className="min-h-screen bg-stone-50 px-5 py-12 text-stone-900">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6"><Brand /></div>
        <h1 className="text-3xl font-semibold tracking-tight">{text.displays}</h1>
        <p className="mt-3 max-w-2xl text-stone-600">{text.displaysDescription}</p>
        <p className="mt-5 text-sm text-stone-500">{text.comingSoon}</p>
      </div>
    </main>
  );
}