import type { Metadata } from "next";
import { Brand } from "@/app/components/shared/brand";
import { translations } from "@/src/lib/translations";

export const metadata: Metadata = { title: "Invitation | RangerWise" };

export default function InvitePage() {
  const text = translations.en;
  return (
    <main className="flex-1 bg-stone-50 px-5 py-12 text-stone-900">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6"><Brand /></div>
        <h1 className="text-3xl font-semibold tracking-tight">{text.joinOrganization}</h1>
        <p className="mt-3 text-stone-600">{text.comingSoon}</p>
      </div>
    </main>
  );
}