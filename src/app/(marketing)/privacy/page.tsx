import type { Metadata } from "next";

import { REPOSITORY_URL } from "@/features/marketing/content";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What this application stores about you.",
  alternates: { canonical: "/privacy" },
};

const sections = [
  {
    title: "Accounts",
    body: "Your name, email address, profile details and, for password accounts, a password hash. Signing in sets cookies needed to keep you signed in. Each session records its IP address and browser so you can review and revoke it.",
  },
  {
    title: "Contact form",
    body: "Your name, email address and message, so that the person running this deployment can reply.",
  },
  {
    title: "Newsletter",
    body: "Your email address and subscription status. Nothing is confirmed until you press the button behind the emailed link. Unsubscribing records that you left.",
  },
  {
    title: "Abuse protection",
    body: "IP addresses and hashed email addresses are counted to limit repeated requests.",
  },
  {
    title: "Who is responsible",
    body: "This is open-source software. Whoever runs this deployment controls the data. Use the contact form to ask them for a copy or removal.",
  },
];

export default function PrivacyPage() {
  return (
    <article className="mx-auto w-full max-w-2xl space-y-8 px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Privacy</h1>
      {sections.map((section) => (
        <section key={section.title} className="space-y-2">
          <h2 className="font-semibold">{section.title}</h2>
          <p className="text-muted-foreground">{section.body}</p>
        </section>
      ))}
      <p className="text-sm">
        The{" "}
        <a className="underline" href={REPOSITORY_URL}>
          source code
        </a>{" "}
        shows exactly what is stored.
      </p>
    </article>
  );
}
