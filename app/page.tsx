
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ContentTracker from "@/components/ContentTracker";

type ContentType = "movie" | "tv" | "anime" | "kdrama";

type Content = {
  id: number;
  title: string;
  overview: string;
  release_date: string;
  rating: number;
  poster_path: string | null;
  backdrop_path: string | null;
  media_type?: string;
};

const categories: { label: string; value: ContentType }[] = [
  { label: "Movies", value: "movie" },
  { label: "TV Shows", value: "tv" },
  { label: "Anime", value: "anime" },
  { label: "K-Dramas", value: "kdrama" },
];

export default function Home() {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<ContentType>("movie");
  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const categoryName =
    categories.find((item) => item.value === category)?.label || "Movies";

  useEffect(() => {
    const query = search.trim();
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/movies?query=${encodeURIComponent(query)}&type=${category}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Could not load content.");
        }

        const data = await response.json();
        setContents(data.results || []);
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError("Something went wrong. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, query ? 400 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, category]);

  return (
    <main className="min-h-screen bg-[#070910] text-white">

      {/* HEADER */}

      <header className="sticky top-[76px] z-30 border-b border-white/[0.06] bg-[#080b12]/95 px-5 py-5 backdrop-blur-xl md:px-10">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-blue-400">
              Your entertainment universe
            </p>
            <h2 className="mt-1 text-xl font-black tracking-tight">
              Discover
            </h2>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-blue-400/20 bg-blue-500/[0.07] px-4 py-2 sm:flex">
            <span className="h-2 w-2 rounded-full bg-blue-400" />
            <span className="text-[10px] font-bold tracking-[0.2em] text-blue-300">
              ANISHVERSE
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1500px] px-5 py-8 md:px-10 md:py-10">

        {/* INTRODUCTION */}

        <section className="relative overflow-hidden rounded-3xl border border-white/[0.07] bg-gradient-to-br from-[#101c34] via-[#0c1425] to-[#090d17] p-7 md:p-12">
          <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-blue-500/10 blur-[100px]" />

          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/[0.08] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-300">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-400" />
              Explore your universe
            </span>

            <h1 className="mt-6 text-4xl font-black leading-tight tracking-tight md:text-6xl">
              Discover stories.
              <span className="block text-blue-400">
                Build your universe.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-slate-400 md:text-base">
              Find your next favourite movie, discover amazing series,
              explore anime and K-Dramas, and keep track of everything
              you watch.
            </p>

            <button
              onClick={() =>
                document.getElementById("content-search")?.focus()
              }
              className="mt-8 rounded-xl bg-blue-500 px-6 py-3.5 text-xs font-bold tracking-wide transition hover:bg-blue-400"
            >
              START EXPLORING <span className="ml-2">→</span>
            </button>
          </div>

          <div className="pointer-events-none absolute -bottom-24 right-8 hidden h-72 w-72 rounded-full border border-blue-400/[0.08] md:block" />
          <div className="pointer-events-none absolute -bottom-16 right-16 hidden h-52 w-52 rounded-full border border-blue-400/[0.12] md:block" />
          <div className="pointer-events-none absolute -bottom-8 right-24 hidden h-32 w-32 rounded-full border border-blue-400/[0.18] md:block" />
        </section>

        {/* CATEGORY SELECTOR */}

        <section className="mt-12">
          <div className="mb-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-blue-400">
              Browse by category
            </p>
            <h3 className="mt-2 text-2xl font-bold">
              Explore your interests
            </h3>
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((item) => (
              <button
                key={item.value}
                onClick={() => setCategory(item.value)}
                className={`rounded-full border px-5 py-3 text-xs font-semibold transition ${
                  category === item.value
                    ? "border-blue-400 bg-blue-500 text-white shadow-lg shadow-blue-950/40"
                    : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-blue-400/40 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>

        {/* SEARCH */}

        <section className="mt-12">
          <div className="mb-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-blue-400">
              Find something to watch
            </p>
            <h3 className="mt-2 text-2xl font-bold">
              Search {categoryName}
            </h3>
          </div>

          <div className="relative max-w-2xl">
            <span className="absolute left-5 top-1/2 -translate-y-1/2 text-xl text-slate-500">
              ⌕
            </span>

            <input
              id="content-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search for ${categoryName.toLowerCase()}...`}
              className="w-full rounded-2xl border border-white/10 bg-[#0d1220] py-4 pl-14 pr-5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/10"
            />
          </div>
        </section>

        {/* RESULTS */}

        <section className="mt-10">

          {loading && (
            <div className="rounded-2xl border border-white/[0.06] bg-[#0c111c] py-20 text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-blue-400/20 border-t-blue-400" />
              <p className="mt-5 text-xs font-semibold tracking-widest text-blue-300">
                LOADING YOUR UNIVERSE...
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-red-400/20 bg-red-500/[0.05] p-6 text-center text-sm text-red-400">
              {error}
            </div>
          )}

          {!loading && !error && contents.length > 0 && (
            <>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-xl font-bold">
                    {search.trim()
                      ? "Search Results"
                      : `Popular ${categoryName}`}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {contents.length} titles to explore
                  </p>
                </div>

                <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[9px] font-bold uppercase tracking-widest text-slate-500">
                  Powered by TMDB
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">

                {contents.map((item) => (
                  <article
                    key={`${category}-${item.id}`}
                    onClick={() => {
                      if (category === "movie") {
                        router.push(`/movies/${item.id}`);
                      } else {
                        router.push(`/tv/${item.id}`);
                      }
                    }}
                    className="group min-w-0 cursor-pointer"
                  >

                    {/* POSTER */}

                    <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111827] shadow-lg shadow-black/20 transition duration-300 group-hover:-translate-y-1 group-hover:border-blue-400/40 group-hover:shadow-xl group-hover:shadow-blue-950/30">

                      {item.poster_path ? (
                        <img
                          src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center p-4 text-center text-xs text-slate-500">
                          No Poster Available
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                      <div className="absolute left-3 top-3 rounded-md border border-white/10 bg-black/60 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-blue-300 backdrop-blur-md">
                        {categoryName}
                      </div>

                      <div className="absolute right-3 top-3 rounded-md bg-black/75 px-2 py-1.5 text-[11px] font-bold text-yellow-400 backdrop-blur-md">
                        ★ {Number(item.rating || 0).toFixed(1)}
                      </div>

                      <div className="absolute bottom-3 left-3 right-3">
                        <p className="text-[10px] font-semibold uppercase tracking-widest text-white/70">
                          {item.release_date
                            ? item.release_date.substring(0, 4)
                            : "Release date unavailable"}
                        </p>
                      </div>
                    </div>

                    {/* CARD INFORMATION */}

                    <div className="px-1 pt-3">
                      <h4 className="truncate text-sm font-bold transition group-hover:text-blue-300">
                        {item.title}
                      </h4>

                      <div
                        className="mt-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ContentTracker
                          contentType={category}
                          contentId={item.id}
                          compact
                        />
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3">
                        <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500">
                          View Details
                        </span>
                        <span className="text-xs text-blue-400 transition group-hover:translate-x-1">
                          →
                        </span>
                      </div>
                    </div>
                  </article>
                ))}

              </div>
            </>
          )}

          {!loading && !error && contents.length === 0 && (
            <div className="rounded-2xl border border-white/[0.06] bg-[#0c111c] px-6 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-500/[0.08] text-2xl text-blue-400">
                ⌕
              </div>

              <h4 className="mt-5 text-lg font-bold">
                Your next favourite is waiting.
              </h4>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                No titles found. Try another search or category.
              </p>
            </div>
          )}

        </section>

        {/* FOOTER */}

        <footer className="mt-24 border-t border-white/[0.06] py-8 text-center">
          <p className="text-xs font-black tracking-[0.35em] text-blue-400">
            ANISHVERSE
          </p>

          <p className="mt-2 text-[10px] tracking-widest text-slate-600">
            YOUR PERSONAL ENTERTAINMENT UNIVERSE
          </p>
        </footer>

      </div>
    </main>
  );
}
