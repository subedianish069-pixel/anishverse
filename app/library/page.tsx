"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type ContentType = "movie" | "tv" | "anime" | "kdrama";
type FilterType = "all" | ContentType;

type LibraryItem = {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
  rating: number;
  contentType: ContentType;
  status: string;
};

type Detail = {
  title: string;
  poster_path: string | null;
  release_date: string;
  rating: number;
};

// ---------- Memory (fast loading) ----------
// 1. libraryMemory keeps the finished list while you move between pages.
// 2. detailMemory keeps poster, year and rating for each title.
//    It is also saved in this browser tab, so a refresh stays fast.

const STORAGE_KEY = "anishverse-library-details-v1";

const detailMemory = new Map<string, Detail>();
let libraryMemory: { userId: string; items: LibraryItem[] } | null = null;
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

function stampClass(status: string) {
  if (status === "watched" || status === "completed") {
    return "border-oxblood bg-oxblood/25 text-ivory";
  }
  if (status === "watching") {
    return "border-copper text-copper";
  }
  return "border-rule text-tan";
}

export default function LibraryPage() {
  const supabase = createClient();

  const [items, setItems] = useState<LibraryItem[]>([]);
  const [filter, setFilter] = useState<FilterType>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadLibrary() {
      loadDetailsFromStorage();

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (!active) return;

      if (authError || !authData.user) {
        setItems([]);
        setLoading(false);
        return;
      }

      const userId = authData.user.id;

      // Show the remembered library straight away, then refresh quietly.
      if (libraryMemory && libraryMemory.userId === userId) {
        setItems(libraryMemory.items);
        setLoading(false);
      } else {
        setLoading(true);
      }

      setError("");

      const [movieResult, showResult] = await Promise.all([
        supabase
          .from("watch_history")
          .select("movie_id, content_type")
          .eq("user_id", userId),

        supabase
          .from("show_progress")
          .select("show_id, content_type, status")
          .eq("user_id", userId),
      ]);

      if (!active) return;

      if (movieResult.error || showResult.error) {
        setError(
          movieResult.error?.message ||
            showResult.error?.message ||
            "Unable to load your library."
        );
        setLoading(false);
        return;
      }

      const trackedItems: {
        id: number;
        contentType: ContentType;
        status: string;
      }[] = [];

      for (const item of movieResult.data || []) {
        trackedItems.push({
          id: item.movie_id,
          contentType: item.content_type as ContentType,
          status: "watched",
        });
      }

      for (const item of showResult.data || []) {
        trackedItems.push({
          id: item.show_id,
          contentType: item.content_type as ContentType,
          status: item.status,
        });
      }

      // Fetch details in small groups. Remembered titles come back instantly.
      const built: (LibraryItem | null)[] = [];
      const groupSize = 12;

      for (let i = 0; i < trackedItems.length; i += groupSize) {
        const group = trackedItems.slice(i, i + groupSize);

        const results = await Promise.all(
          group.map(async (item) => {
            const detail = await fetchDetail(item.contentType, item.id);
            if (!detail) return null;

            return {
              id: item.id,
              title: detail.title,
              poster_path: detail.poster_path,
              release_date: detail.release_date,
              rating: detail.rating,
              contentType: item.contentType,
              status: item.status,
            } as LibraryItem;
          })
        );

        built.push(...results);
        if (!active) return;
      }

      saveDetailsToStorage();

      const finalItems = built
        .filter((item): item is LibraryItem => item !== null)
        .sort((a, b) => a.title.localeCompare(b.title));

      libraryMemory = { userId, items: finalItems };

      setItems(finalItems);
      setLoading(false);
    }

    loadLibrary();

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

  // Group by first letter, like an archive index
  const groups: { letter: string; list: LibraryItem[] }[] = [];
  for (const item of filteredItems) {
    const first = item.title.charAt(0).toUpperCase();
    const letter = /[A-Z]/.test(first) ? first : "#";
    const last = groups[groups.length - 1];
    if (last && last.letter === letter) {
      last.list.push(item);
    } else {
      groups.push({ letter, list: [item] });
    }
  }

  const gridClass =
    "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7";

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
            Your personal collection
          </p>
          <h1 className="mt-3 font-display text-5xl leading-none md:text-6xl">
            My Library
          </h1>
          <p className="mt-4 font-mono text-xs uppercase tracking-label text-tan">
            {counts.all} {counts.all === 1 ? "title" : "titles"} filed
          </p>
        </header>

        {/* DRAWER TABS WITH COUNTS */}

        <div
          role="group"
          aria-label="Library category"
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
                Loading your library
              </p>
              <div className={gridClass} aria-hidden="true">
                {Array.from({ length: 14 }).map((_, i) => (
                  <div key={i}>
                    <div className="sp-skeleton aspect-[2/3] rounded-sm bg-leather" />
                    <div className="sp-skeleton mt-3 h-3 w-3/4 rounded-sm bg-leather" />
                  </div>
                ))}
              </div>
            </>
          ) : error ? (
            <p role="alert" className="py-16 text-center text-sm text-[#E07A85]">
              {error}
            </p>
          ) : items.length === 0 ? (
            <div className="py-20 text-center">
              <h2 className="font-display text-3xl">Nothing here yet</h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-tan">
                Start tracking movies and shows to build your personal library.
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
              Nothing filed in this drawer yet.
            </p>
          ) : (
            <div className="space-y-14">
              {groups.map((group) => (
                <section key={group.letter}>
                  <div className="reveal mb-6 flex items-center gap-4">
                    <h2 className="font-display text-4xl leading-none text-ivory">
                      {group.letter}
                    </h2>
                    <div className="h-px flex-1 bg-rule" />
                    <span className="font-mono text-[11px] uppercase tracking-label text-tan">
                      {group.list.length}
                    </span>
                  </div>

                  <div className={gridClass}>
                    {group.list.map((item) => (
                      <Link
                        key={`${item.contentType}-${item.id}`}
                        href={
                          item.contentType === "movie"
                            ? `/movies/${item.id}`
                            : `/tv/${item.id}`
                        }
                        className="group block min-w-0"
                      >
                        <div className="tilt relative aspect-[2/3] overflow-hidden rounded-sm border border-rule bg-leather shadow-poster hover:shadow-lift">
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

                        <div className="pt-3">
                          <h3 className="truncate text-sm font-semibold text-ivory transition-colors duration-200 group-hover:text-copper">
                            {item.title}
                          </h3>

                          <p className="mt-1 font-mono text-[11px] uppercase tracking-label text-tan">
                            {item.release_date
                              ? item.release_date.slice(0, 4)
                              : "N/A"}{" "}
                            · {item.rating.toFixed(1)}
                          </p>

                          <span
                            className={`mt-2 inline-block rounded-sm border px-2 py-0.5 font-mono text-[10px] uppercase tracking-label ${stampClass(
                              item.status
                            )}`}
                          >
                            {item.status.replace("_", " ")}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}