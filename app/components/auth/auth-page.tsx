"use client";

import Link from "next/link";
import { AuthForm } from "./auth-form";
import { useLocale } from "@/app/components/shared/locale-provider";
import { translations } from "@/src/lib/translations";
import { Brand } from "@/app/components/shared/brand";
import { ParkLandscape } from "@/app/components/shared/illustrations/park-landscape";

export function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const text = translations[useLocale()];
  const isSignup = mode === "signup";

  return (
    <main className="flex flex-1 items-center justify-center bg-stone-50 px-5 py-12 text-stone-900">
      <div className="grid w-full max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-20">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="inline-flex rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
          >
            <Brand size="large" />
          </Link>
          <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-lg shadow-emerald-950/5 sm:p-8">
            <h1 className="text-3xl font-semibold tracking-tight">
              {isSignup ? text.signupTitle : text.loginTitle}
            </h1>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              {isSignup ? text.signupDescription : text.loginDescription}
            </p>
            <AuthForm mode={mode} />
          </div>
        </div>
        <ParkLandscape variant="operations" />
      </div>
    </main>
  );
}
