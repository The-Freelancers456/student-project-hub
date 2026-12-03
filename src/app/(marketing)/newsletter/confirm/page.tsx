import type { Metadata } from "next";

import { NewsletterTokenCard } from "@/features/marketing/components/newsletter-token-card";
import { firstParam, type SearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Confirm subscription", robots: { index: false } };

export default async function ConfirmSubscriptionPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const token = firstParam((await searchParams).token) ?? "";
  return (
    <div className="px-4">
      <NewsletterTokenCard intent="confirm" token={token} />
    </div>
  );
}
