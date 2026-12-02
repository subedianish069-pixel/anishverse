
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type WatchHistory = {
  movie_id: number;
  content_type: string;
};

type ShowProgress = {
  show_id: number;
  content_type: string;
  status: string;
};

type WatchlistItem = {
  movie_id: number;
  content_type: string;
};

export default function StatisticsPage() {
  const [watchedMovies, setWatchedMovies] = useState<WatchHistory[]>([]);
  const [showProgress, setShowProgress] = useState<ShowProgress[]>([]);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadStatistics() {
      const supabase = createClient();

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setError("Please sign in to view your statistics.");
          return;
        }

        const [historyResult, progressResult, watchlistResult] =
          await Promise.all([
            supabase
              .from("watch_history")
              .select("movie_id, content_type")
              .eq("user_id", user.id),

            supabase
              .from("show_progress")
              .select("show_id, content_type, status")
              .eq("user_id", user.id),

            supabase
              .from("watchlist")
              .select("movie_id, content_type")
              .eq("user_id", user.id),
          ]);

        if (historyResult.error) throw historyResult.error;
        if (progressResult.error) throw progressResult.error;
        if (watchlistResult.error) throw watchlistResult.error;

        setWatchedMovies(historyResult.data || []);
        setShowProgress(progressResult.data || []);
        setWatchlist(watchlistResult.data || []);
      } catch (err) {
        console.error("Statistics loading error:", err);
        setError("Unable to load your statistics.");
      } finally {
        setLoading(false);
      }
    }

    loadStatistics();
  }, []);

  // Count movies from watch history
  const totalMovies = watchedMovies.filter(
    (item) => item.content_type === "movie"
  ).length;

  // Count completed shows by category
  const completedItems = showProgress.filter(
    (item) => item.status === "completed"
  );

  const totalTV = completedItems.filter(
    (item) => item.content_type === "tv"
  ).length;

  const totalAnime = completedItems.filter(
    (item) => item.content_type === "anime"
  ).length;

  const totalKDrama = completedItems.filter(
    (item) => item.content_type === "kdrama"
  ).length;

  const completedShows = completedItems.length;

  // Other show progress statuses
  const currentlyWatching = showProgress.filter(
    (item) => item.status === "watching"
  ).length;

  const onHold = showProgress.filter(
    (item) => item.status === "on_hold"
  ).length;

  const dropped = showProgress.filter(
    (item) => item.status === "dropped"
  ).length;

  // Overall statistics
  const totalWatched = totalMovies + completedShows;
  const totalWatchlist = watchlist.length;

  const categories = [
    { label: "MOVIES", value: totalMovies },
    { label: "TV SHOWS", value: totalTV },
    { label: "ANIME", value: totalAnime },
    { label: "K-DRAMAS", value: totalKDrama },
  ];

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#050914] text-slate-400">
        Loading your statistics...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#050914] text-white">
      <header className="border-b border-white/10 bg-[#080e1b] px-6 py-8 md:px-12">
        <Link
          href="/"
          className="text-sm font-semibold text-blue-400 transition hover:text-blue-300"
        >
          ← BACK TO ANISHVERSE
        </Link>

        <div className="mx-auto mt-12 max-w-7xl">
          <p className="text-xs font-bold tracking-[0.35em] text-blue-400">
            YOUR ENTERTAINMENT JOURNEY
          </p>

          <h1 className="mt-3 text-4xl font-black tracking-tight md:text-6xl">
            STATISTICS
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-6 text-slate-400">
            A breakdown of everything you've watched and everything
            waiting on your watchlist.
          </p>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-12 md:px-12">
        {error ? (
          <p className="py-20 text-center text-red-400">{error}</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "TOTAL WATCHED",
                  value: totalWatched,
                  description: "Movies and completed shows",
                },
                {
                  label: "WATCHLIST",
                  value: totalWatchlist,
                  description: "Titles waiting to be watched",
                },
                {
                  label: "CURRENTLY WATCHING",
                  value: currentlyWatching,
                  description: "Shows in progress",
                },
                {
                  label: "COMPLETED SHOWS",
                  value: completedShows,
                  description: "Finished television and animated shows",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-white/10 bg-[#0b101c] p-6"
                >
                  <p className="text-[10px] font-bold tracking-[0.2em] text-slate-500">
                    {stat.label}
                  </p>

                  <p className="mt-4 text-4xl font-black text-white">
                    {stat.value}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    {stat.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-12 grid gap-8 lg:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-[#0b101c] p-6">
                <h2 className="text-lg font-bold">
                  WATCHED BY CATEGORY
                </h2>

                <p className="mt-2 text-xs text-slate-500">
                  Your watched content breakdown
                </p>

                <div className="mt-8 space-y-6">
                  {categories.map((category) => {
                    const percentage =
                      totalWatched > 0
                        ? (category.value / totalWatched) * 100
                        : 0;

                    return (
                      <div key={category.label}>
                        <div className="mb-2 flex justify-between text-sm">
                          <span className="font-semibold text-slate-300">
                            {category.label}
                          </span>

                          <span className="text-blue-400">
                            {category.value}
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-[#1b2638]">
                          <div
                            className="h-full rounded-full bg-blue-500 transition-all"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#0b101c] p-6">
                <h2 className="text-lg font-bold">
                  SHOW PROGRESS
                </h2>

                <p className="mt-2 text-xs text-slate-500">
                  Your television and anime tracking activity
                </p>

                <div className="mt-8 space-y-5">
                  {[
                    { label: "WATCHING", value: currentlyWatching },
                    { label: "COMPLETED", value: completedShows },
                    { label: "ON HOLD", value: onHold },
                    { label: "DROPPED", value: dropped },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between border-b border-white/5 pb-4"
                    >
                      <span className="text-sm font-semibold text-slate-400">
                        {item.label}
                      </span>

                      <span className="text-xl font-bold text-white">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
