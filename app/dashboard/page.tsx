import type { Metadata } from "next";
import { Suspense } from "react";
import { ApiDashboard } from "./api-dashboard";

export const metadata: Metadata = { title: "Dashboard | RangerWise" };

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<p className="p-8 text-stone-600">Loading dashboard...</p>}>
      <ApiDashboard searchParams={searchParams} />
    </Suspense>
  );
}