"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createOrganization } from "@/app/actions/organization-api";
import { useLocale } from "@/app/components/shared/locale-provider";
import { translations, type Locale } from "@/src/lib/translations";
import { invitationHref } from "@/src/lib/invitations";

const initialState = { status: "idle" as const };

export function ApiOnboarding() {
  const router = useRouter();
  const locale = useLocale();
  const text = translations[locale];
  const [state, action, pending] = useActionState(createOrganization, initialState);
  const [languages, setLanguages] = useState<Locale[]>(["en", "fr"]);

  useEffect(() => {
    if (state.status === "success") {
      const query = new URLSearchParams({ module: "organization", organization: state.organizationId });
      router.replace(`/dashboard?${query}`);
      router.refresh();
    }
  }, [router, state]);

  return (
    <main className="flex-1 bg-stone-50 px-5 py-10 text-stone-900">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight">{text.onboardingTitle}</h1>
        <p className="mt-2 max-w-2xl leading-7 text-stone-600">{text.onboardingDescription}</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <form action={action} className="rounded-xl border border-stone-200 bg-white p-6">
            <h2 className="text-xl font-semibold">{text.createOrganization}</h2>
            <p className="mt-2 text-sm text-stone-600">{text.createOrganizationHint}</p>
            <label className="mt-4 block text-sm font-semibold" htmlFor="organization-name">{text.organizationName}
              <input id="organization-name" className="mt-2 block w-full rounded-lg border border-stone-400 bg-white px-4 py-3 text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700" name="name" required maxLength={100} />
            </label>
            <fieldset className="mt-4">
              <legend className="text-sm font-semibold">{text.onboardingLanguages}</legend>
              <p className="mt-1 text-sm text-stone-600">{text.onboardingLanguagesHint}</p>
              <div className="mt-3 flex flex-wrap gap-5">
                {(["en", "fr"] as const).map((language) => (
                  <label key={language} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="languages" value={language} checked={languages.includes(language)}
                      onChange={(event) => setLanguages((current) => event.target.checked
                        ? [...current, language]
                        : current.filter((value) => value !== language))} />
                    {language === "en" ? text.english : text.french}
                  </label>
                ))}
              </div>
            </fieldset>
            <button type="submit" disabled={pending || !languages.length}
              className="mt-4 rounded-lg bg-emerald-800 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60">
              {pending ? text.saving : text.createOrganization}
            </button>
            {state.status === "invalid" && <p role="alert" className="mt-3 text-sm text-red-800">{text.onboardingLanguagesInvalid}</p>}
            {state.status === "failed" && <p role="alert" className="mt-3 text-sm text-red-800">{text.organizationError}</p>}
          </form>
          <section aria-labelledby="join-organization-heading" className="rounded-xl border border-stone-200 bg-white p-6">
            <h2 id="join-organization-heading" className="text-xl font-semibold">{text.joinOrganization}</h2>
            <Link href={invitationHref()} className="mt-4 inline-block text-sm font-semibold text-emerald-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
              {text.pendingInvitations}
            </Link>
          </section>
        </div>
      </div>
    </main>
  );
}