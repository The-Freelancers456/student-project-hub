import { Check, ChevronDown } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { faqs, features, plans, steps, testimonials } from "@/features/marketing/content";
import { cn } from "@/lib/utils";
import { Section } from "./section";

export function Features() {
  return (
    <Section
      id="features"
      title="Everything a project needs"
      description="Each card says whether you can use it now or whether it is still planned."
    >
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(({ icon: Icon, title, description, available }) => (
          <li key={title} className="rounded-2xl glass p-5 transition hover:-translate-y-0.5">
            <div className="mb-4 flex items-center justify-between">
              <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              <span
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-xs font-medium",
                  available ? "border-success/50 text-success" : "text-muted-foreground",
                )}
              >
                {available ? "Available" : "Planned"}
              </span>
            </div>
            <h3 className="mb-1 font-semibold">{title}</h3>
            <p className="text-sm text-muted-foreground">{description}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function HowItWorks() {
  return (
    <Section id="how-it-works" title="How it works">
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => (
          <li key={step.title} className="rounded-2xl glass p-5">
            <span className="mb-4 grid size-9 place-items-center rounded-full border font-semibold">
              {index + 1}
            </span>
            <h3 className="mb-1 font-semibold">{step.title}</h3>
            <p className="text-sm text-muted-foreground">{step.description}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function Testimonials() {
  if (testimonials.length === 0) return null;
  return (
    <Section id="testimonials" title="What students say">
      <ul className="grid gap-4 md:grid-cols-3">
        {testimonials.map((item) => (
          <li key={item.name} className="rounded-2xl glass p-5">
            <blockquote className="mb-4">{item.quote}</blockquote>
            <p className="text-sm font-semibold">{item.name}</p>
            <p className="text-sm text-muted-foreground">{item.role}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function Pricing() {
  return (
    <Section id="pricing" title="Pricing" description="There are no paid plans and no payments.">
      <div className="mx-auto grid max-w-3xl gap-4 md:grid-cols-2">
        {plans.map((plan) => (
          <Card key={plan.name} className="flex flex-col gap-4">
            <div>
              <h3 className="font-semibold">{plan.name}</h3>
              <p className="my-2 text-4xl font-semibold tracking-tight">{plan.price}</p>
              <p className="text-sm text-muted-foreground">{plan.description}</p>
            </div>
            <ul className="flex-1 space-y-2 text-sm">
              {plan.points.map((point) => (
                <li key={point} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                  {point}
                </li>
              ))}
            </ul>
            <Button asChild variant="outline">
              <Link href="/sign-up">Get started</Link>
            </Button>
          </Card>
        ))}
      </div>
    </Section>
  );
}

export function Faq() {
  return (
    <Section id="faq" title="Frequently asked questions">
      <div className="mx-auto max-w-2xl space-y-3">
        {faqs.map((item) => (
          // Native disclosure: keyboard support without any JavaScript.
          <details key={item.question} className="group rounded-xl glass px-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
              {item.question}
              <ChevronDown
                className="size-4 shrink-0 transition group-open:rotate-180"
                aria-hidden
              />
            </summary>
            <p className="pb-4 text-sm text-muted-foreground">{item.answer}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}
