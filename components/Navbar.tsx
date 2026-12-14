"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function NavbarLinks() {
  const pathname = usePathname();
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getUser().then(({ data }) => {
      setUserId(data.user?.id ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const links = [
    { name: "Discover", short: "Discover", href: "/" },
    { name: "My Library", short: "Library", href: "/library" },
    { name: "Watchlist", short: "Watchlist", href: "/watchlist" },
    { name: "Actors", short: "Actors", href: "/actors" },
    { name: "Statistics", short: "Stats", href: "/statistics" },
    { name: "People", short: "People", href: "/people" },
  ];

  const allLinks = userId
    ? [
        ...links,
        { name: "Profile", short: "Profile", href: `/profile/${userId}` },
      ]
    : links;

  return (
    <>
      {/* Top bar (tablet and desktop) */}
      <header className="sticky top-0 z-50 border-b border-rule bg-charcoal/90 backdrop-blur-md">
        <nav
          aria-label="Main"
          className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-6"
        >
          <Link href="/" className="flex shrink-0 items-center gap-3">
            <Image
              src="/anishverse-av-monogram.png"
              alt="ANISHVERSE Logo"
              width={36}
              height={36}
              className="h-9 w-9 object-contain mix-blend-screen"
            />
            <span className="font-display text-2xl uppercase tracking-[0.08em] text-ivory">
              Anishverse
            </span>
          </Link>

          <div className="hidden h-full items-stretch gap-1 md:flex">
            {allLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex items-center px-3 text-xs font-medium uppercase tracking-label transition-colors duration-200 ease-soft ${
                    active ? "text-ivory" : "text-tan hover:text-ivory"
                  }`}
                >
                  {link.name}
                  {active && (
                    <span className="absolute inset-x-3 bottom-0 h-0.5 bg-copper" />
                  )}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Bottom bar (phones) */}
      <nav
        aria-label="Main (mobile)"
        className="fixed inset-x-0 bottom-0 z-50 flex border-t border-rule bg-charcoal/95 backdrop-blur-md md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        {allLinks.map((link) => {
          const active = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex-1 py-3.5 text-center text-[10px] font-medium uppercase tracking-label transition-colors duration-200 ease-soft ${
                active ? "text-copper" : "text-tan"
              }`}
            >
              {active && (
                <span className="absolute inset-x-3 top-0 h-0.5 bg-copper" />
              )}
              {link.short}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

export default function Navbar() {
  return (
    <Suspense fallback={<div className="h-16 border-b border-rule bg-charcoal" />}>
      <NavbarLinks />
    </Suspense>
  );
}