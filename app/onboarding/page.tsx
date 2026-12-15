import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/src/lib/auth-guard";
import { getCurrentDisplayLanguage } from "@/src/lib/user-preferences";
import { translations } from "@/src/lib/translations";
import { UserPreferencesMenu } from "@/app/components/auth/user-preferences-menu";
import { AcceptInvitationForm, CreateOrganizationForm } from "@/app/components/onboarding/onboarding-forms";
import { Brand } from "@/app/components/shared/brand";

async function Onboarding() {
  const session = await getSession();
  if (!session) redirect("/login");
  const text = translations[await getCurrentDisplayLanguage()];
  return (
    <main className="flex-1 bg-stone-50 px-5 py-10 text-stone-900">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Brand />
          <UserPreferencesMenu />
        </div>
        <h1 className="mt-10 text-3xl font-semibold tracking-tight">{text.onboardingTitle}</h1>
        <p className="mt-2 max-w-2xl leading-7 text-stone-600">{text.onboardingDescription}</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <CreateOrganizationForm />
          <AcceptInvitationForm />
        </div>
      </div>
    </main>
  );
}

export default function OnboardingPage() {
  return <Suspense fallback={<p className="p-8">Loading...</p>}><Onboarding /></Suspense>;
}
