"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { useState } from "react";

import { Brand, BrandMark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { navLinks } from "@/features/marketing/content";
import { APP_NAME, HOME_PATH, SIGN_IN_PATH } from "@/lib/constants";

function AccountLinks({ signedIn }: { signedIn: boolean }) {
  if (signedIn) {
    return (
      <Button asChild size="sm">
        <Link href={HOME_PATH}>Go to dashboard</Link>
      </Button>
    );
  }
  return (
    <>
      <Button asChild size="sm" variant="ghost">
        <Link href={SIGN_IN_PATH}>Sign in</Link>
      </Button>
      <Button asChild size="sm">
        <Link href="/sign-up">Get started</Link>
      </Button>
    </>
  );
}

export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="hidden sm:block">
          <Brand />
        </div>
        <Link href="/" aria-label={APP_NAME} className="rounded-lg sm:hidden">
          <BrandMark />
        </Link>

        <nav aria-label="Main" className="hidden gap-6 text-sm lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-sm text-muted-foreground transition hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <AccountLinks signedIn={signedIn} />
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open menu" className="lg:hidden">
                <Menu aria-hidden />
              </Button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
              <Dialog.Content
                aria-describedby={undefined}
                className="fixed inset-x-3 top-3 z-50 rounded-2xl border bg-popover p-4 shadow-xl"
              >
                <div className="mb-2 flex items-center justify-between">
                  <Dialog.Title className="font-semibold">Menu</Dialog.Title>
                  <Dialog.Close asChild>
                    <Button variant="ghost" size="icon" aria-label="Close menu">
                      <X aria-hidden />
                    </Button>
                  </Dialog.Close>
                </div>
                <nav aria-label="Main" className="grid">
                  {navLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setOpen(false)}
                      className="rounded-lg px-3 py-2.5 text-sm hover:bg-muted"
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
}
