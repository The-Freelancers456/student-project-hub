import { ArrowRight, CodeXml } from "lucide-react";
import Link from "next/link";

import { FadeIn } from "@/components/fade-in";
import { Button } from "@/components/ui/button";
import { REPOSITORY_URL } from "@/features/marketing/content";
import { HOME_PATH } from "@/lib/constants";

function AnimatedBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden [mask-image:linear-gradient(to_bottom,black_60%,transparent)]"
    >
      <div className="absolute top-0 left-[8%] size-72 rounded-full bg-indigo-500/25 blur-3xl motion-safe:animate-drift" />
      <div className="absolute top-24 right-[6%] size-80 rounded-full bg-cyan-400/20 blur-3xl [animation-delay:-6s] motion-safe:animate-drift" />
      <div className="absolute bottom-0 left-[40%] size-64 rounded-full bg-fuchsia-500/15 blur-3xl [animation-delay:-11s] motion-safe:animate-drift" />
      <div className="absolute inset-0 grid-fade" />
    </div>
  );
}

export function Hero({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="relative isolate px-4 pt-20 pb-16 sm:px-6 sm:pt-28">
      <AnimatedBackground />
      <FadeIn className="mx-auto max-w-3xl space-y-6 text-center">
        <p className="mx-auto w-fit rounded-full glass px-4 py-1.5 text-xs font-medium">
          Open source · In early development
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
          Your final-year project, from idea to submission
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-pretty text-muted-foreground">
          One workspace for planning, tasks, files, reports, slides and viva practice. Projects,
          teams and tasks work today and the rest is being built in the open.
        </p>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild>
            <Link href={signedIn ? HOME_PATH : "/sign-up"}>
              {signedIn ? "Go to dashboard" : "Create a free account"}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <a href={REPOSITORY_URL} rel="noreferrer">
              <CodeXml aria-hidden />
              View the source
            </a>
          </Button>
        </div>
      </FadeIn>
    </section>
  );
}
