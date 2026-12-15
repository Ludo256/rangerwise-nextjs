import type { Metadata } from "next";
import { AuthPage } from "@/app/components/auth/auth-page";

export const metadata: Metadata = { title: "Create account | RangerWise" };

export default function SignupPage() {
  return <AuthPage mode="signup" />;
}
