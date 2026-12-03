"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";
import { Button, Input, Label, Select, Textarea } from "@/components/ui";

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setError("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = {
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      topic: String(form.get("topic") ?? ""),
      message: String(form.get("message") ?? ""),
      website: String(form.get("website") ?? ""),
    };
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
            ? result.error
            : "We couldn’t send your message. Please try again.";
        throw new Error(message);
      }
      setStatus("sent");
      formElement.reset();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "We couldn’t send your message. Please try again.");
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div aria-live="polite" className="rounded-card border border-green-200 bg-green-50 p-6 text-green-900 dark:border-green-900 dark:bg-green-950/30 dark:text-green-100">
        <h2 className="font-semibold">Your message is on its way</h2>
        <p className="mt-2 text-sm leading-6">Thanks for reaching out. We’ll reply to the email address you provided.</p>
        <button className="mt-4 min-h-11 rounded-control border border-current px-4 text-sm font-semibold" onClick={() => setStatus("idle")} type="button">Send another message</button>
      </div>
    );
  }

  return (
    <form className="space-y-5" onSubmit={submit}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label className="mb-2 block text-sm font-medium" htmlFor="contact-name">Your name</Label>
          <Input autoComplete="name" id="contact-name" maxLength={100} name="name" required />
        </div>
        <div>
          <Label className="mb-2 block text-sm font-medium" htmlFor="contact-email">Email address</Label>
          <Input autoComplete="email" id="contact-email" maxLength={254} name="email" required type="email" />
        </div>
      </div>
      <div>
        <Label className="mb-2 block text-sm font-medium" htmlFor="contact-topic">What can we help with?</Label>
        <Select defaultValue="product" id="contact-topic" name="topic">
          <option value="product">Product question</option>
          <option value="billing">Billing</option>
          <option value="privacy">Privacy</option>
          <option value="other">Something else</option>
        </Select>
      </div>
      <div>
        <Label className="mb-2 block text-sm font-medium" htmlFor="contact-message">Your message</Label>
        <Textarea id="contact-message" maxLength={3000} minLength={15} name="message" required />
      </div>
      <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
        <Label htmlFor="contact-website">Leave this blank</Label>
        <Input autoComplete="off" id="contact-website" name="website" tabIndex={-1} />
      </div>
      {status === "error" && <p aria-live="polite" className="rounded-control border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{error}</p>}
      <Button disabled={status === "sending"} type="submit">
        {status === "sending" && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
        {status === "sending" ? "Sending message…" : "Send message"}
      </Button>
      <p className="text-xs leading-5 text-muted">Please don’t include passwords, payment details, or private customer information.</p>
    </form>
  );
}
