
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

export default function StatisticsPage() {
  const [watchedMovies, setWatchedMovies] = useState<WatchHistory[]>([]);
  const [showProgress, setShowProgress] = useState<ShowProgress[]>([]);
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

        const [historyResult, progressResult] = await Promise.all([
          supabase
            .from("watch_history")
            .select("movie_id, content_type")
            .eq("user_id", user.id),

          supabase
            .from("show_progress")
            .select("show_id, content_type, status")
            .eq("user_id", user.id),
        ]);

        if (historyResult.error) throw historyResult.error;
        if (progressResult.error) throw progressResult.error;

        setWatchedMovies(historyResult.data || []);
        setShowProgress(progressResult.data || []);
      } catch (err) {
        console.error("Statistics loading error:", err);
        setError("Unable to load your statistics.");
      } finally {
        setLoading(false);
      }
    }

    loadStatistics();
  }, []);

  const totalMovies = watchedMovies.filter(
    (item) => item.content_type === "movie"
  ).length;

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

  const totalWatched =
    totalMovies + completedItems.length;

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
            Every story you've watched, all in one place.
          </p>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-12 md:px-12">
        {error ? (
          <p className="py-20 text-center text-red-400">{error}</p>
        ) : (
          <>
            {/* TOTAL WATCHED */}

            <div className="relative overflow-hidden rounded-2xl border border-blue-400/20 bg-gradient-to-br from-[#142747] via-[#0d192d] to-[#0b101c] px-6 py-12 text-center shadow-xl shadow-blue-950/20 md:py-16">
              <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-blue-500/10 blur-[90px]" />

              <div className="relative">
                <p className="text-xs font-bold tracking-[0.3em] text-blue-300">
                  YOUR ENTERTAINMENT COLLECTION
                </p>

                <p className="mt-5 text-6xl font-black tracking-tight text-white md:text-8xl">
                  {totalWatched}
                </p>

                <p className="mt-3 text-sm font-bold tracking-[0.25em] text-blue-400">
                  TOTAL WATCHED
                </p>

                <p className="mt-3 text-xs text-slate-400">
                  Movies and completed shows
                </p>
              </div>
            </div>

            {/* CATEGORY BREAKDOWN */}

            <div className="mt-14">
              <div className="mb-7">
                <p className="text-xs font-bold tracking-[0.3em] text-blue-400">
                  YOUR COLLECTION
                </p>

                <h2 className="mt-2 text-2xl font-bold">
                  Watched by Category
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Explore your entertainment journey.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {categories.map((category) => (
                  <div
                    key={category.label}
                    className="group rounded-2xl border border-white/10 bg-[#0b101c] p-7 transition duration-300 hover:-translate-y-1 hover:border-blue-400/40 hover:bg-[#101a2b]"
                  >
                    <p className="text-xs font-bold tracking-[0.2em] text-slate-400 transition group-hover:text-blue-300">
                      {category.label}
                    </p>

                    <p className="mt-5 text-5xl font-black text-white">
                      {category.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
