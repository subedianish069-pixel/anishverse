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
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    async function loadStatistics() {
      const supabase = createClient();

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setSignedOut(true);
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

  // ---------- Same counting rules as before ----------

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

  const totalWatched = totalMovies + completedItems.length;

  // ---------- New: shows still in progress ----------

  const inProgress = showProgress.filter(
    (item) => item.status === "watching"
  ).length;
  const onHold = showProgress.filter(
    (item) => item.status === "on_hold"
  ).length;
  const dropped = showProgress.filter(
    (item) => item.status === "dropped"
  ).length;

  const categories = [
    { label: "Movies", value: totalMovies, dot: "bg-copper" },
    { label: "TV Shows", value: totalTV, dot: "bg-oxblood" },
    { label: "Anime", value: totalAnime, dot: "bg-[#7C8A63]" },
    { label: "K-Dramas", value: totalKDrama, dot: "bg-tan" },
  ];

  const stripSummary = categories
    .map((category) => `${category.label}: ${category.value}`)
    .join(", ");

  if (loading) {
    return (
      <main className="min-h-screen bg-transparent text-ivory">
        <div className="mx-auto max-w-[1100px] px-5 py-10 md:px-10 md:py-14">
          <p role="status" className="sr-only">
            Loading your statistics
          </p>
          <div aria-hidden="true">
            <div className="sp-skeleton h-3 w-40 rounded-sm bg-leather" />
            <div className="sp-skeleton mt-4 h-14 w-72 rounded-sm bg-leather" />
            <div className="sp-skeleton mt-16 h-28 w-48 rounded-sm bg-leather" />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-transparent text-ivory">
      <div className="mx-auto max-w-[1100px] px-5 py-10 md:px-10 md:py-14">
        {/* TITLE */}

        <header>
          <Link
            href="/"
            className="font-mono text-[11px] uppercase tracking-label text-tan transition-colors duration-200 hover:text-copper"
          >
            ← Discover
          </Link>

          <p className="mt-8 font-mono text-[11px] uppercase tracking-label text-tan">
            Your entertainment journey
          </p>
          <h1 className="mt-3 font-display text-5xl leading-none md:text-6xl">
            Statistics
          </h1>
          <p className="mt-4 text-sm text-tan">
            Every story you&rsquo;ve watched, all in one place.
          </p>
        </header>

        <section className="mt-14">
          {error ? (
            <div className="py-16 text-center">
              <p role="alert" className="text-sm text-[#E07A85]">
                {error}
              </p>
              {signedOut && (
                <Link
                  href="/login"
                  className="mt-6 inline-block rounded-sm bg-copper px-6 py-3 text-xs font-semibold uppercase tracking-label text-charcoal transition-colors duration-200 ease-soft hover:bg-copper-hover active:bg-copper-active"
                >
                  Sign in
                </Link>
              )}
            </div>
          ) : (
            <>
              {/* TOTAL WATCHED */}

              <div className="reveal border-y border-copper/40 py-14 text-center md:py-20">
                <p className="font-display text-8xl leading-none text-ivory md:text-[10rem]">
                  {totalWatched}
                </p>
                <p className="mt-6 font-mono text-xs uppercase tracking-label text-copper">
                  Total watched
                </p>
                <p className="mt-2 text-xs text-tan">
                  Movies and completed shows
                </p>
              </div>

              {/* FILM STRIP */}

              <div className="reveal mt-14">
                {totalWatched > 0 ? (
                  <div
                    role="img"
                    aria-label={`Watched by category. ${stripSummary}`}
                    className="flex h-7 w-full gap-0.5 overflow-hidden rounded-sm"
                  >
                    {categories
                      .filter((category) => category.value > 0)
                      .map((category) => (
                        <div
                          key={category.label}
                          style={{ flexGrow: category.value, flexBasis: 0 }}
                          className={category.dot}
                          title={`${category.label}: ${category.value}`}
                        />
                      ))}
                  </div>
                ) : (
                  <div className="flex h-7 w-full items-center rounded-sm border border-dashed border-rule px-3 font-mono text-[11px] uppercase tracking-label text-tan">
                    Nothing watched yet
                  </div>
                )}
              </div>

              {/* CATEGORY NUMBERS */}

              <div className="reveal mt-8 grid grid-cols-2 md:grid-cols-4">
                {categories.map((category) => (
                  <div
                    key={category.label}
                    className="border-t border-rule py-6 pr-4 md:border-l md:border-t-0 md:py-2 md:pl-6 md:pr-2 md:first:border-l-0 md:first:pl-0"
                  >
                    <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-label text-tan">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full ${category.dot}`}
                      />
                      {category.label}
                    </p>
                    <p className="mt-3 font-display text-6xl leading-none text-ivory">
                      {category.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* IN PROGRESS LINE */}

              <div className="reveal mt-12 flex flex-wrap items-baseline gap-x-8 gap-y-3 border-t border-rule pt-6">
                <p className="font-mono text-[11px] uppercase tracking-label text-tan">
                  Shows
                </p>

                <p className="font-mono text-xs uppercase tracking-label text-ivory">
                  <span className="text-copper">In progress</span>{" "}
                  <span className="ml-1 text-base">{inProgress}</span>
                </p>
                <p className="font-mono text-xs uppercase tracking-label text-tan">
                  On hold <span className="ml-1 text-base text-ivory">{onHold}</span>
                </p>
                <p className="font-mono text-xs uppercase tracking-label text-tan">
                  Dropped <span className="ml-1 text-base text-ivory">{dropped}</span>
                </p>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}