import type { Metadata } from "next";
import { AuthPage } from "@/app/components/auth/auth-page";

export const metadata: Metadata = { title: "Sign in | RangerWise" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return <AuthPage mode="login" searchParams={searchParams} />;
}
