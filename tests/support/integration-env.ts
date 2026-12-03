import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { testDatabaseUrl } from "./test-database";

Object.assign(process.env, {
  DATABASE_URL: testDatabaseUrl(),
  BETTER_AUTH_SECRET: "integration-test-secret-0123456789abcdef",
  BETTER_AUTH_URL: "http://localhost:3000",
  MAIL_TRANSPORT: "file",
  MAIL_OUTBOX_DIR: mkdtempSync(path.join(tmpdir(), "sph-mail-")),
  GITHUB_CLIENT_ID: "test-client",
  GITHUB_CLIENT_SECRET: "test-secret",
  GOOGLE_CLIENT_ID: "",
  GOOGLE_CLIENT_SECRET: "",
  CLIENT_IP_HEADER: "x-forwarded-for",
  AUTH_RATE_LIMIT: "on",
});
