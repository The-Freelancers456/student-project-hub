import type { MailMessage } from "@/server/adapters/mail";

const escapes: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => escapes[char]!);

interface ActionEmail {
  to: string;
  name: string;
  url: string;
}

function actionEmail(
  { to, name, url }: ActionEmail,
  content: { subject: string; intro: string; action: string },
): MailMessage {
  const footer = "The link expires in 1 hour. If you did not ask for this, ignore this email.";
  return {
    to,
    subject: content.subject,
    text: `Hi ${name},\n\n${content.intro}\n\n${url}\n\n${footer}`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px">
  <h2>Student Project Hub</h2>
  <p>Hi ${escapeHtml(name)},</p>
  <p>${content.intro}</p>
  <p><a href="${escapeHtml(url)}" style="display:inline-block;padding:10px 18px;background:#4f46e5;color:#fff;border-radius:8px;text-decoration:none">${content.action}</a></p>
  <p style="color:#666;font-size:13px">${footer}</p>
</div>`,
  };
}

export const verificationEmail = (input: ActionEmail) =>
  actionEmail(input, {
    subject: "Verify your email address",
    intro: "Confirm your email address to activate your account.",
    action: "Verify email",
  });

export const passwordResetEmail = (input: ActionEmail) =>
  actionEmail(input, {
    subject: "Reset your password",
    intro: "Use this link to choose a new password.",
    action: "Reset password",
  });
