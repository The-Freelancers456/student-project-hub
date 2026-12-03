import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import type { MailMessage } from "../../src/server/adapters/mail/types";

/** Polls the file outbox for the newest message to an address matching a subject. */
export async function waitForMailLink(directory: string, to: string, subject: RegExp) {
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    const files = await readdir(directory).catch(() => [] as string[]);
    for (const file of files.sort().reverse()) {
      const raw = await readFile(path.join(directory, file), "utf8");
      if (!raw.endsWith("}")) continue;
      const message = JSON.parse(raw) as MailMessage;
      if (message.to !== to || !subject.test(message.subject)) continue;
      const link = message.text.match(/https?:\/\/\S+/)?.[0];
      if (link) return link;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`No "${subject}" email arrived for ${to}`);
}
