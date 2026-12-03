import Link from "next/link";

import { Brand } from "@/components/brand";
import { navLinks, REPOSITORY_URL } from "@/features/marketing/content";

const linkClasses = "rounded-sm text-muted-foreground transition hover:text-foreground";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-sm sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <Brand />
          <p className="text-muted-foreground">Open source under the MIT licence.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} className={linkClasses}>
              {link.label}
            </Link>
          ))}
          <Link href="/privacy" className={linkClasses}>
            Privacy
          </Link>
          <a href={REPOSITORY_URL} rel="noreferrer" className={linkClasses}>
            GitHub
          </a>
        </nav>
      </div>
    </footer>
  );
}
