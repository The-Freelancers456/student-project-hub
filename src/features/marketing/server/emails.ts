import { APP_NAME } from "@/lib/constants";
import type { MailMessage } from "@/server/adapters/mail";
import { escapeHtml } from "@/server/auth/emails";

const wrap = (body: string) =>
  `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px">
  <h2>${APP_NAME}</h2>
  ${body}
</div>`;

export function newsletterConfirmationEmail(input: {
  to: string;
  confirmUrl: string;
  unsubscribeUrl: string;
}): MailMessage {
  const note = "The link works for 7 days. If you did not ask for this, ignore this email.";
  return {
    to: input.to,
    subject: "Confirm your newsletter subscription",
    text: `Confirm your subscription:\n\n${input.confirmUrl}\n\n${note}\n\nUnsubscribe at any time:\n${input.unsubscribeUrl}`,
    html: wrap(`<p><a href="${escapeHtml(input.confirmUrl)}">Confirm your subscription</a></p>
  <p style="color:#666;font-size:13px">${note}</p>
  <p style="color:#666;font-size:13px"><a href="${escapeHtml(input.unsubscribeUrl)}">Unsubscribe</a></p>`),
  };
}

export function contactNotificationEmail(input: {
  to: string;
  name: string;
  email: string;
  message: string;
}): MailMessage {
  return {
    to: input.to,
    subject: "New contact form message",
    text: `From: ${input.name} <${input.email}>\n\n${input.message}`,
    html: wrap(`<p>From: ${escapeHtml(input.name)} &lt;${escapeHtml(input.email)}&gt;</p>
  <p style="white-space:pre-wrap">${escapeHtml(input.message)}</p>`),
  };
}
