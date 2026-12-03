import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

import {
  cancelSubscription,
  confirmSubscription,
  requestSubscription,
  submitContactMessage,
} from "../../src/features/marketing/server/marketing-service";
import { db } from "../../src/server/db";
import { consumeRateLimit } from "../../src/server/rate-limit-repository";
import { waitForMailLink } from "../support/mail";

const outbox = process.env.MAIL_OUTBOX_DIR!;
const uniqueEmail = () => `reader-${randomUUID()}@example.test`;
const uniqueIp = () => `test-${randomUUID()}`;

const tokenFor = async (email: string) =>
  new URL(await waitForMailLink(outbox, email, /Confirm/)).searchParams.get("token")!;

const subscriber = (email: string) => db.newsletterSubscriber.findUnique({ where: { email } });

afterAll(async () => {
  const where = { email: { endsWith: "@example.test" } };
  await db.newsletterSubscriber.deleteMany({ where });
  await db.contactMessage.deleteMany({ where });
  await db.rateLimit.deleteMany({ where: { key: { startsWith: "public:" } } });
  await db.$disconnect();
});

describe("rate limit", () => {
  it("holds under concurrent requests and resets after the window", async () => {
    const key = uniqueIp();
    const results = await Promise.all(
      Array.from({ length: 10 }, () => consumeRateLimit(key, 3, 60)),
    );
    expect(results.filter(Boolean)).toHaveLength(3);

    await db.rateLimit.update({ where: { key }, data: { lastRequest: Date.now() - 61_000 } });
    expect(await consumeRateLimit(key, 3, 60)).toBe(true);
    await db.rateLimit.delete({ where: { key } });
  });
});

describe("contact form", () => {
  it("stores messages and limits one address", async () => {
    const email = uniqueEmail();
    const ip = uniqueIp();
    const outcomes = [];
    for (let attempt = 0; attempt < 6; attempt++) {
      outcomes.push(await submitContactMessage({ name: "Asha", email, message: "Hello team" }, ip));
    }
    expect(outcomes).toEqual([...Array(5).fill("accepted"), "limited"]);
    expect(await db.contactMessage.count({ where: { email } })).toBe(5);
  });
});

describe("newsletter", () => {
  it("confirms only with the emailed token, which is stored hashed", async () => {
    const email = uniqueEmail();
    await requestSubscription(email, uniqueIp());
    const token = await tokenFor(email);

    const pending = await subscriber(email);
    expect(pending?.confirmedAt).toBeNull();
    expect(pending?.tokenHash).not.toBe(token);

    expect(await confirmSubscription("A".repeat(43))).toBe(false);
    expect(await confirmSubscription(token)).toBe(true);
    expect((await subscriber(email))?.confirmedAt).not.toBeNull();

    expect(await cancelSubscription(token)).toBe(true);
    expect(await confirmSubscription(token)).toBe(false);
  });

  it("refuses an expired confirmation link", async () => {
    const email = uniqueEmail();
    await requestSubscription(email, uniqueIp());
    const token = await tokenFor(email);
    await db.newsletterSubscriber.update({
      where: { email },
      data: { createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000) },
    });
    expect(await confirmSubscription(token)).toBe(false);
  });

  it("keeps a confirmed subscription unchanged on repeat requests", async () => {
    const email = uniqueEmail();
    await requestSubscription(email, uniqueIp());
    await confirmSubscription(await tokenFor(email));
    const before = await subscriber(email);

    expect(await requestSubscription(email, uniqueIp())).toBe("accepted");
    expect(await subscriber(email)).toEqual(before);
  });
});
