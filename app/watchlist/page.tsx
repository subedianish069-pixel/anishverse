"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type ContentType = "movie" | "tv" | "anime" | "kdrama";
type FilterType = "all" | ContentType;

type WatchlistItem = {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
  rating: number;
  contentType: ContentType;
};

type Detail = {
  title: string;
  poster_path: string | null;
  release_date: string;
  rating: number;
};

// ---------- Memory (fast loading) ----------
// watchlistMemory keeps the finished list while you move between pages.
// detailMemory keeps poster, year and rating for each title.
// It shares the same browser-tab storage as the Library page.

const STORAGE_KEY = "anishverse-library-details-v1";

const detailMemory = new Map<string, Detail>();
let watchlistMemory: { userId: string; items: WatchlistItem[] } | null = null;
let detailsLoadedFromStorage = false;

function loadDetailsFromStorage() {
  if (detailsLoadedFromStorage || typeof window === "undefined") return;
  detailsLoadedFromStorage = true;

  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    const entries = JSON.parse(raw) as [string, Detail][];
    for (const [key, value] of entries) {
      detailMemory.set(key, value);
    }
  } catch {
    // If storage is blocked or broken, we simply load from the server.
  }
}

function saveDetailsToStorage() {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(Array.from(detailMemory.entries()))
    );
  } catch {
    // Ignore storage errors.
  }
}

function detailKey(contentType: ContentType, id: number) {
  return `${contentType === "movie" ? "movie" : "tv"}-${id}`;
}

async function fetchDetail(
  contentType: ContentType,
  id: number
): Promise<Detail | null> {
  const key = detailKey(contentType, id);
  const cached = detailMemory.get(key);
  if (cached) return cached;

  try {
    const endpoint =
      contentType === "movie" ? `/api/movie/${id}` : `/api/tv/${id}`;

    const response = await fetch(endpoint);
    if (!response.ok) return null;

    const data = await response.json();

    const detail: Detail = {
      title: data.title || data.name || "Unknown Title",
      poster_path: data.poster_path || null,
      release_date: data.release_date || data.first_air_date || "",
      rating: data.vote_average || 0,
    };

    detailMemory.set(key, detail);
    return detail;
  } catch {
    return null;
  }
}

const filters: { label: string; value: FilterType }[] = [
  { label: "All", value: "all" },
  { label: "Movies", value: "movie" },
  { label: "TV Shows", value: "tv" },
  { label: "Anime", value: "anime" },
  { label: "K-Dramas", value: "kdrama" },
];

const typeLabels: Record<ContentType, string> = {
  movie: "Movie",
  tv: "TV Show",
  anime: "Anime",
  kdrama: "K-Drama",
};

export default function WatchlistPage() {
  const supabase = createClient();

  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [filter, setFilter] = useState<FilterType>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadWatchlist() {
      loadDetailsFromStorage();

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (!active) return;

      if (authError || !authData.user) {
        setItems([]);
        setSignedOut(true);
        setLoading(false);
        return;
      }

      const userId = authData.user.id;

      // Show the remembered list straight away, then refresh quietly.
      if (watchlistMemory && watchlistMemory.userId === userId) {
        setItems(watchlistMemory.items);
        setLoading(false);
      } else {
        setLoading(true);
      }

      setError("");

      // Only YOUR saved titles
      const { data, error: listError } = await supabase
        .from("watchlist")
        .select("movie_id, content_type")
        .eq("user_id", userId);

      if (!active) return;

      if (listError) {
        setError(listError.message);
        setLoading(false);
        return;
      }

      if (!data || data.length === 0) {
        watchlistMemory = { userId, items: [] };
        setItems([]);
        setLoading(false);
        return;
      }

      // Fetch details in small groups. Remembered titles come back instantly.
      const built: (WatchlistItem | null)[] = [];
      const groupSize = 12;

      for (let i = 0; i < data.length; i += groupSize) {
        const group = data.slice(i, i + groupSize);

        const results = await Promise.all(
          group.map(async (item) => {
            const contentType = item.content_type as ContentType;
            const detail = await fetchDetail(contentType, item.movie_id);
            if (!detail) return null;

            return {
              id: item.movie_id,
              title: detail.title,
              poster_path: detail.poster_path,
              release_date: detail.release_date,
              rating: detail.rating,
              contentType,
            } as WatchlistItem;
          })
        );

        built.push(...results);
        if (!active) return;
      }

      saveDetailsToStorage();

      const finalItems = built
        .filter((item): item is WatchlistItem => item !== null)
        .sort((a, b) => a.title.localeCompare(b.title));

      watchlistMemory = { userId, items: finalItems };

      setItems(finalItems);
      setLoading(false);
    }

    loadWatchlist();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts: Record<FilterType, number> = {
    all: items.length,
    movie: items.filter((item) => item.contentType === "movie").length,
    tv: items.filter((item) => item.contentType === "tv").length,
    anime: items.filter((item) => item.contentType === "anime").length,
    kdrama: items.filter((item) => item.contentType === "kdrama").length,
  };

  const filteredItems =
    filter === "all"
      ? items
      : items.filter((item) => item.contentType === filter);

  const gridClass =
    "grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6";

  return (
    <main className="min-h-screen bg-transparent text-ivory">
      <div className="mx-auto max-w-[1400px] px-5 py-10 md:px-10 md:py-14">
        {/* TITLE */}

        <header>
          <Link
            href="/"
            className="font-mono text-[11px] uppercase tracking-label text-tan transition-colors duration-200 hover:text-copper"
          >
            ← Discover
          </Link>

          <p className="mt-8 font-mono text-[11px] uppercase tracking-label text-tan">
            Saved for later
          </p>
          <h1 className="mt-3 font-display text-5xl leading-none md:text-6xl">
            My Watchlist
          </h1>
          <p className="mt-4 font-mono text-xs uppercase tracking-label text-tan">
            {counts.all} {counts.all === 1 ? "ticket" : "tickets"} in your queue
          </p>
        </header>

        {/* TABS WITH COUNTS */}

        <div
          role="group"
          aria-label="Watchlist category"
          className="mt-12 flex flex-wrap gap-x-1 gap-y-2 border-b border-rule"
        >
          {filters.map((item) => {
            const active = filter === item.value;
            return (
              <button
                key={item.value}
                onClick={() => setFilter(item.value)}
                aria-pressed={active}
                className={`relative px-4 pb-3 pt-4 text-xs font-medium uppercase tracking-label transition-colors duration-200 ease-soft ${
                  active
                    ? "bg-umber text-ivory"
                    : "text-tan hover:text-ivory"
                }`}
              >
                {active && (
                  <span className="absolute inset-x-0 top-0 h-0.5 bg-copper" />
                )}
                {item.label}
                <span
                  className={`ml-2 font-mono text-[11px] ${
                    active ? "text-copper" : "text-tan/70"
                  }`}
                >
                  {counts[item.value]}
                </span>
              </button>
            );
          })}
        </div>

        {/* CONTENT */}

        <section className="mt-10">
          {loading ? (
            <>
              <p role="status" className="sr-only">
                Loading your watchlist
              </p>
              <div className={gridClass} aria-hidden="true">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i}>
                    <div className="sp-skeleton aspect-[2/3] rounded-sm bg-leather" />
                    <div className="sp-skeleton mt-3 h-12 rounded-sm bg-leather" />
                  </div>
                ))}
              </div>
            </>
          ) : signedOut ? (
            <div className="py-20 text-center">
              <h2 className="font-display text-3xl">Sign in to see your queue</h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-tan">
                Your watchlist belongs to your account.
              </p>
              <Link
                href="/login"
                className="mt-7 inline-block rounded-sm bg-copper px-6 py-3 text-xs font-semibold uppercase tracking-label text-charcoal transition-colors duration-200 ease-soft hover:bg-copper-hover active:bg-copper-active"
              >
                Sign in
              </Link>
            </div>
          ) : error ? (
            <p role="alert" className="py-16 text-center text-sm text-[#E07A85]">
              {error}
            </p>
          ) : items.length === 0 ? (
            <div className="py-20 text-center">
              <h2 className="font-display text-3xl">Your queue is empty</h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-tan">
                Add movies and shows you want to watch, and they will line up
                here like tickets.
              </p>
              <Link
                href="/"
                className="mt-7 inline-block rounded-sm bg-copper px-6 py-3 text-xs font-semibold uppercase tracking-label text-charcoal transition-colors duration-200 ease-soft hover:bg-copper-hover active:bg-copper-active"
              >
                Explore Anishverse
              </Link>
            </div>
          ) : filteredItems.length === 0 ? (
            <p className="py-16 text-center text-sm text-tan">
              No tickets in this section yet.
            </p>
          ) : (
            <div className={gridClass}>
              {filteredItems.map((item) => (
                <Link
                  key={`${item.contentType}-${item.id}`}
                  href={
                    item.contentType === "movie"
                      ? `/movies/${item.id}`
                      : `/tv/${item.id}`
                  }
                  className="reveal group block min-w-0"
                >
                  <div className="tilt overflow-hidden rounded-sm border border-rule bg-umber shadow-poster hover:shadow-lift">
                    <div className="relative aspect-[2/3] bg-leather">
                      {item.poster_path ? (
                        <img
                          src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center p-3 text-center text-xs text-tan">
                          No poster
                        </div>
                      )}
                    </div>

                    {/* Ticket stub, torn along the dashed line */}
                    <div className="border-t-2 border-dashed border-rule px-3 pb-3 pt-3">
                      <p className="font-mono text-[10px] uppercase tracking-label text-copper">
                        Admit one · {typeLabels[item.contentType]}
                      </p>
                      <h3 className="mt-1.5 truncate text-sm font-semibold text-ivory transition-colors duration-200 group-hover:text-copper">
                        {item.title}
                      </h3>
                      <p className="mt-1 font-mono text-[11px] uppercase tracking-label text-tan">
                        {item.release_date
                          ? item.release_date.slice(0, 4)
                          : "N/A"}{" "}
                        · {item.rating.toFixed(1)}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}