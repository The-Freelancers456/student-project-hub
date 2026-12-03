import { APP_NAME } from "@/lib/constants";
import type { MailMessage } from "@/server/adapters/mail";
import { escapeHtml } from "@/server/auth/emails";

export function invitationEmail(input: {
  to: string;
  inviter: string;
  project: string;
  role: string;
  url: string;
}): MailMessage {
  const intro = `${input.inviter} invited you to the project "${input.project}" as ${input.role}.`;
  const note = "The link works for 7 days and only for this email address.";
  return {
    to: input.to,
    subject: `Invitation to a project on ${APP_NAME}`,
    text: `${intro}\n\n${input.url}\n\n${note}`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px">
  <h2>${APP_NAME}</h2>
  <p>${escapeHtml(intro)}</p>
  <p><a href="${escapeHtml(input.url)}">View the invitation</a></p>
  <p style="color:#666;font-size:13px">${note}</p>
</div>`,
  };
}
