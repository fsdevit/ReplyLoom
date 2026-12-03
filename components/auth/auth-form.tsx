"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { z } from "zod";
import { Button, Input, Label } from "@/components/ui";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const emailSchema = z.string().trim().email("Enter a valid email address.").max(254);
const passwordSchema = z.string().min(8, "Use at least 8 characters.").max(128);
const signupSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(100),
  email: emailSchema,
  password: passwordSchema,
});
const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, "Enter your password.") });

export function AuthForm({
  mode,
  configError = false,
  callbackError = false,
  nextPath = "/dashboard",
}: {
  mode: "login" | "signup";
  configError?: boolean;
  callbackError?: boolean;
  nextPath?: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState<"email" | "google" | null>(null);
  const [errorMessage, setErrorMessage] = useState(
    configError ? "Sign-in is not connected yet. Add the Supabase project URL and public anon key to your environment." : "",
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    const parsed = mode === "signup"
      ? signupSchema.safeParse({ name, email, password })
      : loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Check your details and try again.");
      return;
    }

    setLoading("email");
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/dashboard`;
      if (mode === "signup") {
        const data = parsed.data as z.infer<typeof signupSchema>;
        const { data: result, error } = await supabase.auth.signUp({
          email: data.email,
          password: data.password,
          options: { data: { full_name: data.name }, emailRedirectTo: redirectTo },
        });
        if (error) throw error;
        if (result.session) {
          router.replace("/dashboard");
          router.refresh();
        } else {
          router.replace("/verify");
        }
      } else {
        const data = parsed.data as z.infer<typeof loginSchema>;
        const { error } = await supabase.auth.signInWithPassword(data);
        if (error) throw error;
        router.replace(nextPath);
        router.refresh();
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error && error.message.includes("not configured")
          ? error.message
          : mode === "login"
            ? "We couldn’t log you in. Check your email and password, then try again."
            : "We couldn’t create your account. Check your details and try again.",
      );
    } finally {
      setLoading(null);
    }
  }

  async function continueWithGoogle() {
    setErrorMessage("");
    setLoading("google");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(signup ? "/dashboard" : nextPath)}` },
      });
      if (error) throw error;
    } catch (error) {
      setErrorMessage(
        error instanceof Error && error.message.includes("not configured")
          ? error.message
          : "Google sign-in could not start. Try email and password instead.",
      );
      setLoading(null);
    }
  }

  const signup = mode === "signup";
  return (
    <section className="rounded-card border border-border bg-background p-6 shadow-soft sm:p-8">
      <h1 className="font-display text-3xl font-semibold">{signup ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        {signup ? "Start with five reply drafts each month, free." : "Log in to review and manage your reply drafts."}
      </p>
      {errorMessage && <p role="alert" className="mt-5 rounded-control border border-danger/30 bg-danger/5 p-3 text-sm text-danger">{errorMessage}</p>}
      {callbackError && <p role="alert" className="mt-5 rounded-control border border-danger/30 bg-danger/5 p-3 text-sm text-danger">That sign-in link has expired or could not be verified. Request a fresh link and try again.</p>}
      <form className="mt-6 space-y-4" onSubmit={submit} noValidate>
        {signup && (
          <div className="space-y-2">
            <Label htmlFor="full-name">Your name</Label>
            <Input autoComplete="name" id="full-name" maxLength={100} onChange={(event) => setName(event.target.value)} required value={name} />
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input autoComplete="email" id="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input autoComplete={signup ? "new-password" : "current-password"} className="pr-12" id="password" onChange={(event) => setPassword(event.target.value)} required type={showPassword ? "text" : "password"} value={password} />
            <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center text-muted hover:text-foreground" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
            </button>
          </div>
          {signup && <p className="text-xs text-muted">Use at least 8 characters.</p>}
        </div>
        {!signup && <p className="text-right text-sm"><Link className="font-medium text-primary-dark underline-offset-4 hover:underline dark:text-amber-300" href="/forgot-password">Forgot your password?</Link></p>}
        <Button className="w-full" disabled={loading !== null} type="submit">
          {loading === "email" && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
          {signup ? "Create account" : "Log in"}
        </Button>
      </form>
      <div className="my-5 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
      <Button className="w-full" disabled={loading !== null} onClick={continueWithGoogle} type="button" variant="outline">
        {loading === "google" && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
        Continue with Google
      </Button>
      <p className="mt-6 text-center text-sm text-muted">
        {signup ? "Already have an account?" : "New to ReplyMosaic?"}{" "}
        <Link className="font-semibold text-primary-dark underline-offset-4 hover:underline dark:text-amber-300" href={signup ? "/login" : "/signup"}>
          {signup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </section>
  );
}
