import type { Metadata } from "next";
import { headers } from "next/headers";

import { getSession } from "@/features/auth/server/session";
import { ContactForm } from "@/features/marketing/components/contact-form";
import {
  Faq,
  Features,
  HowItWorks,
  Pricing,
  Testimonials,
} from "@/features/marketing/components/content-sections";
import { DashboardPreview } from "@/features/marketing/components/dashboard-preview";
import { Hero } from "@/features/marketing/components/hero";
import { NewsletterForm } from "@/features/marketing/components/newsletter-form";
import { Section } from "@/features/marketing/components/section";
import { structuredData } from "@/features/marketing/structured-data";
import { APP_NAME } from "@/lib/constants";

const title = `${APP_NAME}: manage your final-year project`;
const description =
  "Open-source workspace for final-year students to plan, build, document and present their academic project.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: APP_NAME, title, description, url: "/" },
};

export default async function LandingPage() {
  const signedIn = Boolean(await getSession());
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <>
      <script
        type="application/ld+json"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: structuredData(description) }}
      />
      <Hero signedIn={signedIn} />
      <DashboardPreview />
      <Features />
      <HowItWorks />
      <Testimonials />
      <Pricing />
      <Faq />
      <Section
        id="contact"
        title="Contact"
        description="Questions, ideas or problems? Write to us."
      >
        <div className="mx-auto max-w-2xl">
          <ContactForm />
        </div>
      </Section>
      <Section id="newsletter" title="Follow the progress" description="Hear when features ship.">
        <NewsletterForm />
      </Section>
    </>
  );
}
