import { escapeHtml } from "@/lib/utils";

export function wrapReplyMosaicEmail(input: {
  bodyHtml: string;
  bodyText: string;
  unsubscribeUrl?: string;
}) {
  const unsubscribeHref = input.unsubscribeUrl ? escapeHtml(input.unsubscribeUrl) : "";
  const unsubscribeHtml = unsubscribeHref
    ? `<p style="margin:12px 0 0;color:#64748b;font-size:12px;line-height:18px"><a href="${unsubscribeHref}" style="color:#475569;text-decoration:underline">Unsubscribe from these emails</a></p>`
    : "";
  const unsubscribeText = input.unsubscribeUrl
    ? `\nUnsubscribe: ${input.unsubscribeUrl}`
    : "";
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><style>@media(prefers-color-scheme:dark){.mail-card{background:#111a2e!important;color:#e6edf7!important}.mail-copy{color:#cbd5e1!important}.mail-footer{color:#94a3b8!important}.mail-link{color:#fbbf24!important}}</style></head><body style="margin:0;background:#f8fafc;color:#0f172a;font-family:Arial,Helvetica,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;padding:24px 12px"><tr><td align="center"><table role="presentation" class="mail-card" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden"><tr><td style="background:#1f2937;padding:18px 24px;color:#ffffff"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#f59e0b;margin-right:8px"></span><strong style="font-size:18px;letter-spacing:.2px">ReplyMosaic</strong></td></tr><tr><td class="mail-copy" style="padding:28px 24px;color:#0f172a;font-size:15px;line-height:1.6">${input.bodyHtml}</td></tr><tr><td class="mail-footer" style="border-top:1px solid #e2e8f0;padding:18px 24px;color:#64748b;font-size:12px;line-height:1.5">ReplyMosaic · Every review answered. In your voice.${unsubscribeHtml}</td></tr></table></td></tr></table></body></html>`;
  const text = `${input.bodyText}\n\nReplyMosaic · Every review answered. In your voice.${unsubscribeText}`;
  return { html, text };
}
