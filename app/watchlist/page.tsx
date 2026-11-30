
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
  userId: string;
  username: string;
};

export default function WatchlistPage() {
  const supabase = createClient();

  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [filter, setFilter] = useState<FilterType>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadWatchlist() {
      setLoading(true);
      setError("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setItems([]);
        setError("Please sign in to view community watchlists.");
        setLoading(false);
        return;
      }

      // Load everyone's watchlist
      const { data, error: listError } = await supabase
        .from("watchlist")
        .select("movie_id, content_type, user_id");

      if (listError) {
        setError(listError.message);
        setLoading(false);
        return;
      }

      if (!data || data.length === 0) {
        setItems([]);
        setLoading(false);
        return;
      }

      // Get profile information for all owners
      const userIds = [...new Set(data.map((item) => item.user_id))];

      const { data: profiles, error: profileError } = await supabase
        .from("profiles")
        .select("id, username, full_name")
        .in("id", userIds);

      if (profileError) {
        setError(profileError.message);
        setLoading(false);
        return;
      }

      const profileMap = new Map(
        (profiles || []).map((profile) => [
          profile.id,
          profile.full_name || profile.username || "ANISHVERSE USER",
        ])
      );

      // Fetch TMDB details
      const details = await Promise.all(
        data.map(async (item) => {
          try {
            const contentType = item.content_type as ContentType;

            const endpoint =
              contentType === "movie"
                ? `/api/movie/${item.movie_id}`
                : `/api/tv/${item.movie_id}`;

            const response = await fetch(endpoint);

            if (!response.ok) return null;

            const movie = await response.json();

            return {
              id: item.movie_id,
              title: movie.title || movie.name || "Unknown Title",
              poster_path: movie.poster_path || null,
              release_date:
                movie.release_date || movie.first_air_date || "",
              rating: movie.vote_average || 0,
              contentType,
              userId: item.user_id,
              username:
                profileMap.get(item.user_id) || "ANISHVERSE USER",
            } as WatchlistItem;
          } catch {
            return null;
          }
        })
      );

      setItems(
        details
          .filter((item): item is WatchlistItem => item !== null)
          .sort((a, b) => a.title.localeCompare(b.title))
      );

      setLoading(false);
    }

    loadWatchlist();
  }, []);

  const filteredItems =
    filter === "all"
      ? items
      : items.filter((item) => item.contentType === filter);

  const filters: { label: string; value: FilterType }[] = [
    { label: "ALL", value: "all" },
    { label: "MOVIES", value: "movie" },
    { label: "TV SHOWS", value: "tv" },
    { label: "ANIME", value: "anime" },
    { label: "K-DRAMAS", value: "kdrama" },
  ];

  return (
    <main className="min-h-screen bg-[#050914] text-white">
      <header className="border-b border-white/10 bg-[#080e1b] px-6 py-6 md:px-12">
        <Link
          href="/"
          className="text-sm font-semibold text-blue-400 transition hover:text-blue-300"
        >
          ← BACK TO ANISHVERSE
        </Link>

        <div className="mx-auto mt-10 max-w-7xl">
          <p className="text-xs font-bold tracking-[0.35em] text-blue-400">
            THE COMMUNITY COLLECTION
          </p>

          <h1 className="mt-3 text-4xl font-black tracking-tight md:text-6xl">
            COMMUNITY WATCHLIST
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-6 text-slate-400">
            Discover what everyone in ANISHVERSE is planning to watch.
          </p>

          <p className="mt-5 text-sm text-slate-400">
            {items.length} TITLES SAVED
          </p>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-10 md:px-12">
        <div className="mb-8 flex flex-wrap gap-3">
          {filters.map((item) => (
            <button
              key={item.value}
              onClick={() => setFilter(item.value)}
              className={`rounded-lg px-5 py-3 text-xs font-bold tracking-wider transition ${
                filter === item.value
                  ? "bg-blue-500 text-white"
                  : "border border-white/10 bg-[#0b101c] text-slate-400 hover:border-blue-500 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-24 text-center text-sm text-slate-400">
            Loading community watchlists...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-6 text-center text-sm text-red-400">
            {error}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0b101c] px-6 py-20 text-center">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-blue-500/20 bg-blue-500/5 text-3xl text-blue-400">
              ♡
            </div>

            <h2 className="text-2xl font-bold">
              No titles found
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-400">
              Nobody has added titles to this section yet. Explore ANISHVERSE and add something to your watchlist.
            </p>

            <Link
              href="/"
              className="mt-7 inline-block rounded-lg bg-blue-500 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-600"
            >
              EXPLORE ANISHVERSE
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filteredItems.map((item) => (
              <Link
                key={`${item.userId}-${item.contentType}-${item.id}`}
                href={
                  item.contentType === "movie"
                    ? `/movies/${item.id}`
                    : `/tv/${item.id}`
                }
                className="group overflow-hidden rounded-xl border border-white/10 bg-[#0b101c] transition duration-300 hover:-translate-y-1 hover:border-blue-500/50"
              >
                <div className="relative aspect-[2/3] overflow-hidden bg-[#111827]">
                  {item.poster_path ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-slate-500">
                      NO POSTER
                    </div>
                  )}

                  <div className="absolute left-2 top-2 rounded bg-black/80 px-2 py-1 text-[10px] font-bold uppercase text-blue-300">
                    {item.contentType}
                  </div>
                </div>

                <div className="p-3">
                  <h3 className="line-clamp-1 text-sm font-bold text-white">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {item.release_date
                      ? item.release_date.slice(0, 4)
                      : "Release date unknown"}
                  </p>

                  <p className="mt-3 truncate text-xs text-slate-400">
                    Added by:{" "}
                    <span className="font-semibold text-blue-400">
                      {item.username}
                    </span>
                  </p>

                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-blue-400">
                      IN WATCHLIST
                    </span>

                    <span className="text-xs text-yellow-400">
                      ★ {item.rating.toFixed(1)}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
