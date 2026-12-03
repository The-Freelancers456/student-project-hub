import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import nodemailer from "nodemailer";

import type { Env } from "@/server/env.schema";
import { getEnv } from "@/server/env";
import { logger } from "@/server/logger";
import type { Mailer } from "./types";

export type { Mailer, MailMessage } from "./types";

export function createMailer(env: Env): Mailer {
  switch (env.MAIL_TRANSPORT) {
    case "smtp": {
      const transport = nodemailer.createTransport(env.SMTP_URL);
      return {
        async send(message) {
          await transport.sendMail({ from: env.MAIL_FROM, ...message });
        },
      };
    }
    case "file":
      return {
        async send(message) {
          const directory = path.resolve(/* turbopackIgnore: true */ env.MAIL_OUTBOX_DIR);
          await mkdir(directory, { recursive: true });
          const file = path.join(directory, `${Date.now()}-${randomUUID()}.json`);
          await writeFile(file, JSON.stringify(message), "utf8");
        },
      };
    case "console":
      return {
        async send(message) {
          // Message bodies contain sign-in links, so they never reach production logs.
          if (env.NODE_ENV === "production") {
            logger.warn("Email not sent: configure MAIL_TRANSPORT=smtp", {
              subject: message.subject,
            });
            return;
          }
          logger.info("Email (console transport)", {
            to: message.to,
            subject: message.subject,
            text: message.text,
          });
        },
      };
  }
}

let mailer: Mailer | undefined;

export function getMailer(): Mailer {
  mailer ??= createMailer(getEnv());
  return mailer;
}
