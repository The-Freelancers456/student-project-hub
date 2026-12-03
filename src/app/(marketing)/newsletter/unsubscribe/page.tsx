import type { Metadata } from "next";

import { NewsletterTokenCard } from "@/features/marketing/components/newsletter-token-card";
import { firstParam, type SearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

export default async function UnsubscribePage({ searchParams }: { searchParams: SearchParams }) {
  const token = firstParam((await searchParams).token) ?? "";
  return (
    <div className="px-4">
      <NewsletterTokenCard intent="unsubscribe" token={token} />
    </div>
  );
}
