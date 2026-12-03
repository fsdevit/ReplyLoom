import type { Metadata } from "next";
import { VerifyEmailForm } from "@/components/auth/auth-screens";

export const metadata: Metadata = { title: "Check your email", robots: { index: false, follow: false } };

export default function VerifyPage() {
  return <VerifyEmailForm />;
}
