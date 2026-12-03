import "server-only";

import { createHash } from "node:crypto";
import { Resend } from "resend";
import { getMissingEnvMessage, getServerEnv } from "@/lib/env";
import { escapeHtml } from "@/lib/utils";
import { emailUnsubscribeUrl } from "@/lib/email-preferences";
import { wrapReplyMosaicEmail } from "@/lib/email-template";

type ContactEmail = {
  name: string;
  email: string;
  topic: string;
  message: string;
};

export type UrgentReviewEmailItem = {
  id: string;
  author: string;
  rating: number;
  locationName: string;
};

function getMailer() {
  const env = getServerEnv();
  const from = env.EMAIL_FROM;
  if (!env.RESEND_API_KEY || !from) {
    const missing = [
      !env.RESEND_API_KEY && "RESEND_API_KEY",
      !env.EMAIL_FROM && "EMAIL_FROM",
    ].filter((value): value is string => Boolean(value));
    throw new Error(getMissingEnvMessage(missing));
  }
  return { env, from, resend: new Resend(env.RESEND_API_KEY) };
}

async function deliverEmail(input: {
  to: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
  replyTo?: string;
  unsubscribeUrl?: string;
  idempotencyKey?: string;
}) {
  const { from, resend } = getMailer();
  const content = wrapReplyMosaicEmail(input);
  const headers = input.unsubscribeUrl
    ? {
      "List-Unsubscribe": `<${input.unsubscribeUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    }
    : undefined;
  const { error } = await resend.emails.send({
    from,
    to: [input.to],
    subject: input.subject,
    replyTo: input.replyTo,
    html: content.html,
    text: content.text,
    headers,
  }, input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : undefined);
  if (error) throw new Error("The email provider could not deliver the message.");
}

export async function sendContactEmail(input: ContactEmail) {
  const { CONTACT_TO } = getServerEnv();
  if (!CONTACT_TO) throw new Error(getMissingEnvMessage(["CONTACT_TO"]));
  const safe = {
    name: escapeHtml(input.name),
    email: escapeHtml(input.email),
    topic: escapeHtml(input.topic),
    message: escapeHtml(input.message).replace(/\r?\n/gu, "<br>"),
  };
  await Promise.all([
    deliverEmail({
      to: CONTACT_TO,
      replyTo: input.email,
      subject: `ReplyMosaic contact: ${input.topic}`,
      bodyText: `Name: ${input.name}\nEmail: ${input.email}\nTopic: ${input.topic}\n\n${input.message}`,
      bodyHtml: `<h1 style="margin:0 0 16px;font-size:22px">New contact message</h1><p><strong>Name:</strong> ${safe.name}<br><strong>Email:</strong> ${safe.email}<br><strong>Topic:</strong> ${safe.topic}</p><p>${safe.message}</p>`,
    }),
    deliverEmail({
      to: input.email,
      subject: "We received your message",
      bodyText: `We received your message about ${input.topic}. Someone from ReplyMosaic will follow up by email.`,
      bodyHtml: `<h1 style="margin:0 0 16px;font-size:22px">Thanks for reaching out</h1><p>We received your message about <strong>${safe.topic}</strong>. Someone from ReplyMosaic will follow up by email.</p>`,
    }),
  ]);
}

export async function sendUrgentReviewEmail(input: {
  userId: string;
  to: string;
  businessName: string;
  reviews: UrgentReviewEmailItem[];
}) {
  const { env } = getMailer();
  const unsubscribeUrl = emailUnsubscribeUrl(input.userId, "urgent_alerts");
  const alertDigest = createHash("sha256")
    .update(input.reviews.map((review) => review.id).sort().join(":"))
    .digest("hex");
  const baseUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/u, "");
  const businessName = escapeHtml(input.businessName);
  const items = input.reviews.map((review) => ({
    ...review,
    author: escapeHtml(review.author || "Anonymous reviewer"),
    locationName: escapeHtml(review.locationName),
    url: `${baseUrl}/inbox/${encodeURIComponent(review.id)}`,
  }));
  await deliverEmail({
    to: input.to,
    subject: `Urgent reviews need attention for ${input.businessName}`,
    bodyText: [
      `New urgent reviews need attention for ${input.businessName}.`,
      ...items.map((review) => `${review.locationName}: ${review.rating} stars from ${review.author} — ${review.url}`),
    ].join("\n"),
    bodyHtml: `<h1 style="margin:0 0 16px;font-size:22px">Urgent reviews need attention</h1><p>New urgent reviews need attention for <strong>${businessName}</strong>.</p><ul>${items.map((review) => `<li><a href="${escapeHtml(review.url)}" style="color:#b45309">${review.locationName}: ${review.rating} stars from ${review.author}</a></li>`).join("")}</ul>`,
    unsubscribeUrl,
    idempotencyKey: `urgent-review-alert:${input.userId}:${alertDigest}`,
  });
}

export async function sendGoogleAvailabilityEmail(input: { to: string; name: string }) {
  const { env } = getMailer();
  const greeting = input.name ? `Hello ${escapeHtml(input.name)},` : "Hello,";
  const siteUrl = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/u, "");
  await deliverEmail({
    to: input.to,
    subject: "Google Business Profile connection is available",
    bodyText: `Hello${input.name ? ` ${input.name}` : ""},\n\nGoogle Business Profile access is now enabled for ReplyMosaic. You can connect an account from your location settings: ${siteUrl}/locations`,
    bodyHtml: `<p>${greeting}</p><p>Google Business Profile access is now enabled for ReplyMosaic. You can connect an account from your location settings.</p><p><a href="${escapeHtml(siteUrl)}/locations" style="color:#b45309">Open your locations</a></p>`,
  });
}

export async function sendMonthlyReportEmail(input: {
  userId: string;
  to: string;
  businessName: string;
  locationName: string;
  periodLabel: string;
  reviewCount: number;
  averageRating: number | null;
  responseRate: number;
  reportUrl: string;
}) {
  const unsubscribeUrl = emailUnsubscribeUrl(input.userId, "monthly_reports");
  const reportDigest = createHash("sha256").update(input.reportUrl).digest("hex");
  const businessName = escapeHtml(input.businessName);
  const locationName = escapeHtml(input.locationName);
  const reportUrl = escapeHtml(input.reportUrl);
  const averageRating = input.averageRating === null ? "No ratings yet" : `${input.averageRating.toFixed(1)} out of 5`;
  const responseRate = `${Math.round(input.responseRate * 100)}%`;
  await deliverEmail({
    to: input.to,
    subject: `Your ${input.periodLabel} review report is ready`,
    bodyText: `${input.businessName} — ${input.locationName}\n${input.reviewCount} reviews, average rating ${averageRating}, response rate ${responseRate}.\nView your report: ${input.reportUrl}`,
    bodyHtml: `<h1 style="margin:0 0 16px;font-size:22px">Your ${escapeHtml(input.periodLabel)} report is ready</h1><p>Your review report for <strong>${businessName}</strong> at <strong>${locationName}</strong> is ready.</p><p>${input.reviewCount} reviews · Average rating: ${escapeHtml(averageRating)} · Response rate: ${responseRate}</p><p><a href="${reportUrl}" style="color:#b45309">View your report</a></p>`,
    unsubscribeUrl,
    idempotencyKey: `monthly-report:${input.userId}:${reportDigest}`,
  });
}

export async function sendTeamInvitationEmail(input: { to: string; businessName: string; invitationUrl: string }) {
  const businessName = escapeHtml(input.businessName);
  const invitationUrl = escapeHtml(input.invitationUrl);
  await deliverEmail({
    to: input.to,
    subject: "You’ve been invited to join ReplyMosaic",
    bodyText: `You’ve been invited to help manage reviews for ${input.businessName} on ReplyMosaic. Accept the invitation: ${input.invitationUrl}\n\nIf you weren’t expecting this invitation, you can ignore this email.`,
    bodyHtml: `<h1 style="margin:0 0 16px;font-size:22px">You’ve been invited to join a team</h1><p>You’ve been invited to help manage reviews for <strong>${businessName}</strong> on ReplyMosaic.</p><p><a href="${invitationUrl}" style="display:inline-block;background:#f59e0b;color:#1f2937;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold">Accept invitation</a></p><p>If you weren’t expecting this invitation, you can ignore this email.</p>`,
  });
}

export async function sendUnansweredReviewReminderEmail(input: {
  userId: string;
  to: string;
  reviewCount: number;
  inboxUrl: string;
  weekKey: string;
}) {
  const unsubscribeUrl = emailUnsubscribeUrl(input.userId, "unanswered_reminders");
  const inboxUrl = escapeHtml(input.inboxUrl);
  const message = `You have ${input.reviewCount} review${input.reviewCount === 1 ? "" : "s"} waiting for a reply for more than seven days.`;
  await deliverEmail({
    to: input.to,
    subject: `${input.reviewCount} review${input.reviewCount === 1 ? "" : "s"} still need a reply`,
    bodyText: `${message}\nOpen your inbox: ${input.inboxUrl}`,
    bodyHtml: `<p>${message} <a href="${inboxUrl}" style="color:#b45309">Open your inbox</a>.</p>`,
    unsubscribeUrl,
    idempotencyKey: `unanswered-review-reminder:${input.userId}:${input.weekKey}`,
  });
}

export async function sendPaymentFailedEmail(input: {
  to: string;
  name: string;
  billingUrl: string;
  eventId: string;
}) {
  const greeting = input.name ? `Hello ${escapeHtml(input.name)},` : "Hello,";
  const billingUrl = escapeHtml(input.billingUrl);
  await deliverEmail({
    to: input.to,
    subject: "There was a problem with your ReplyMosaic payment",
    bodyText: `Hello${input.name ? ` ${input.name}` : ""},\n\nWe couldn’t process your latest ReplyMosaic subscription payment. Your plan remains active for now. Please update your payment method in billing settings: ${input.billingUrl}`,
    bodyHtml: `<p>${greeting}</p><h1 style="margin:0 0 16px;font-size:22px">Update your payment method</h1><p>We couldn’t process your latest ReplyMosaic subscription payment. Your plan remains active for now. Please update your payment method in billing settings.</p><p><a href="${billingUrl}" style="color:#b45309">Manage billing</a></p>`,
    idempotencyKey: `stripe-payment-failed:${input.eventId}`,
  });
}

export async function sendPlanUpgradedEmail(input: {
  to: string;
  name: string;
  plan: "pro" | "multi";
  billingUrl: string;
  eventId: string;
}) {
  const greeting = input.name ? `Hello ${escapeHtml(input.name)},` : "Hello,";
  const planLabel = input.plan === "pro" ? "Pro" : "Multi";
  const billingUrl = escapeHtml(input.billingUrl);
  await deliverEmail({
    to: input.to,
    subject: `Your ReplyMosaic ${planLabel} plan is ready`,
    bodyText: `Hello${input.name ? ` ${input.name}` : ""},\n\nYour ReplyMosaic ${planLabel} plan is active. You can review your plan and billing details here: ${input.billingUrl}`,
    bodyHtml: `<p>${greeting}</p><h1 style="margin:0 0 16px;font-size:22px">Your ${planLabel} plan is active</h1><p>Your ReplyMosaic plan is ready. You can review your plan and billing details at any time.</p><p><a href="${billingUrl}" style="color:#b45309">View billing settings</a></p>`,
    idempotencyKey: `stripe-plan-upgraded:${input.eventId}`,
  });
}
