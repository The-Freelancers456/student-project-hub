import "dotenv/config";

/** Tests wipe data, so they refuse any database not clearly marked as a test one. */
export function testDatabaseUrl() {
  const explicit = process.env.TEST_DATABASE_URL;
  const url = new URL(explicit ?? process.env.DATABASE_URL ?? "postgresql://localhost:5432/app");
  if (!explicit) url.pathname = `${url.pathname.replace(/_test$/, "")}_test`;
  if (!url.pathname.endsWith("_test")) {
    throw new Error("TEST_DATABASE_URL must name a database ending in _test");
  }
  return url.toString();
}
