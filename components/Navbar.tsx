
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
    { name: "Discover", href: "/" },
    { name: "My Library", href: "/library" },
    { name: "Watchlist", href: "/watchlist" },
    { name: "Actors", href: "/actors" },
    { name: "Statistics", href: "/statistics" },
    { name: "People", href: "/people" },
  ];

  return (
    <nav className="sticky top-0 z-50 border-b border-white/10 bg-[#080e1b]/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">

        <Link href="/" className="flex shrink-0 items-center gap-3">
          <Image
            src="/anishverse-av-monogram.png"
            alt="ANISHVERSE Logo"
            width={44}
            height={44}
            className="object-contain mix-blend-screen"
          />

          <span className="text-2xl font-bold tracking-wider text-white">
            ANISHVERSE
          </span>
        </Link>

        <div className="flex flex-wrap items-center gap-6">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`text-sm transition-colors ${
                pathname === link.href
                  ? "text-blue-400"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              {link.name}
            </Link>
          ))}

          {userId && (
            <Link
              href={`/profile/${userId}`}
              className={`text-sm transition-colors ${
                pathname === `/profile/${userId}`
                  ? "text-blue-400"
                  : "text-gray-400 hover:text-white"
              }`}
            >
              Profile
            </Link>
          )}
        </div>

      </div>
    </nav>
  );
}

export default function Navbar() {
  return (
    <Suspense fallback={<div className="h-16 bg-[#080e1b]" />}>
      <NavbarLinks />
    </Suspense>
  );
}
