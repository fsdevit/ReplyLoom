"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { z } from "zod";
import { Button, Input, Label } from "@/components/ui";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const emailSchema = z.string().trim().email("Enter a valid email address.").max(254);
const passwordSchema = z.string().min(8, "Use at least 8 characters.").max(128);

function Feedback({ error, success }: { error: string; success: string }) {
  return (
    <>
      {error && <p role="alert" className="mt-5 rounded-control border border-danger/30 bg-danger/5 p-3 text-sm text-danger">{error}</p>}
      {success && <p role="status" className="mt-5 rounded-control border border-success/30 bg-success/5 p-3 text-sm text-success">{success}</p>}
    </>
  );
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      const { error: requestError } = await createSupabaseBrowserClient().auth.resetPasswordForEmail(parsed.data, {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/reset-password?recovery=1")}`,
      });
      if (requestError) throw requestError;
      setSuccess("If an account exists for this address, a password reset link is on its way.");
    } catch (requestError) {
      setError(requestError instanceof Error && requestError.message.includes("not configured")
        ? requestError.message
        : "We couldn’t send a reset link. Check your email address and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-card border border-border bg-background p-6 shadow-soft sm:p-8">
      <h1 className="font-display text-3xl font-semibold">Reset your password</h1>
      <p className="mt-2 text-sm leading-6 text-muted">Enter the email address on your account and we’ll send you a reset link.</p>
      <Feedback error={error} success={success} />
      <form className="mt-6 space-y-4" onSubmit={submit} noValidate>
        <div className="space-y-2"><Label htmlFor="reset-email">Email address</Label><Input autoComplete="email" id="reset-email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} /></div>
        <Button className="w-full" disabled={loading} type="submit">{loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Send reset link</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted"><Link className="font-semibold text-primary-dark hover:underline dark:text-amber-300" href="/login">Back to log in</Link></p>
    </section>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const parsed = passwordSchema.safeParse(password);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Choose a valid password.");
      return;
    }
    if (password !== confirmation) {
      setError("The passwords don’t match.");
      return;
    }
    setLoading(true);
    try {
      const { error: updateError } = await createSupabaseBrowserClient().auth.updateUser({ password: parsed.data });
      if (updateError) throw updateError;
      setSuccess("Your password has been updated. You can now log in.");
      window.setTimeout(() => router.replace("/login"), 1200);
    } catch (updateError) {
      setError(updateError instanceof Error && updateError.message.includes("not configured")
        ? updateError.message
        : "We couldn’t update your password. Open a fresh reset link and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-card border border-border bg-background p-6 shadow-soft sm:p-8">
      <h1 className="font-display text-3xl font-semibold">Choose a new password</h1>
      <p className="mt-2 text-sm leading-6 text-muted">Use at least 8 characters for your new password.</p>
      <Feedback error={error} success={success} />
      <form className="mt-6 space-y-4" onSubmit={submit} noValidate>
        <div className="space-y-2"><Label htmlFor="new-password">New password</Label><Input autoComplete="new-password" id="new-password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} /></div>
        <div className="space-y-2"><Label htmlFor="confirm-password">Confirm new password</Label><Input autoComplete="new-password" id="confirm-password" onChange={(event) => setConfirmation(event.target.value)} required type="password" value={confirmation} /></div>
        <Button className="w-full" disabled={loading} type="submit">{loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Save new password</Button>
      </form>
    </section>
  );
}

export function VerifyEmailForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function resend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }
    setLoading(true);
    try {
      const { error: resendError } = await createSupabaseBrowserClient().auth.resend({
        type: "signup",
        email: parsed.data,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard` },
      });
      if (resendError) throw resendError;
      setSuccess("If your account needs verification, a new link is on its way.");
    } catch (resendError) {
      setError(resendError instanceof Error && resendError.message.includes("not configured")
        ? resendError.message
        : "We couldn’t resend the verification link. Check the email address and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-card border border-border bg-background p-6 shadow-soft sm:p-8">
      <h1 className="font-display text-3xl font-semibold">Check your email</h1>
      <p className="mt-2 text-sm leading-6 text-muted">Open the verification link we sent to finish creating your ReplyMosaic account. If it’s missing, enter your address below and we’ll send it again.</p>
      <Feedback error={error} success={success} />
      <form className="mt-6 space-y-4" onSubmit={resend} noValidate>
        <div className="space-y-2"><Label htmlFor="verify-email">Email address</Label><Input autoComplete="email" id="verify-email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} /></div>
        <Button className="w-full" disabled={loading} type="submit">{loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}Resend verification link</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted"><Link className="font-semibold text-primary-dark hover:underline dark:text-amber-300" href="/login">Back to log in</Link></p>
    </section>
  );
}
