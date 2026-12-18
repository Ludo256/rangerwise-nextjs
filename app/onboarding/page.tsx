import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/app/actions/auth";
import { ApiOnboarding } from "@/app/components/onboarding/api-onboarding";

async function Onboarding() {
  if (!await getCurrentUser()) redirect("/login");
  return <ApiOnboarding />;
}

export default function OnboardingPage() {
  return <Suspense fallback={<p className="p-8">Loading...</p>}><Onboarding /></Suspense>;
}