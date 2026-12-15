import type { Metadata } from "next";
import { AuthPage } from "@/app/components/auth/auth-page";

export const metadata: Metadata = { title: "Sign in | RangerWise" };

export default function LoginPage() {
  return <AuthPage mode="login" />;
}
