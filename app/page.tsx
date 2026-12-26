"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ContentTracker from "@/components/ContentTracker";
import { createClient } from "@/lib/supabase/client";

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

// Titles the signed-in user has already tracked.
// Movies and shows have separate id numbers in TMDB, so we keep two sets.
type Tracked = {
  movies: Set<number>;
  shows: Set<number>;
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

  const [tracked, setTracked] = useState<Tracked>({
    movies: new Set<number>(),
    shows: new Set<number>(),
  });
  const [trackedReady, setTrackedReady] = useState(false);

  const categoryName =
    categories.find((item) => item.value === category)?.label || "Movies";

  // Load everything the user has already tracked (once, when the page opens)
  useEffect(() => {
    let active = true;

    async function loadTracked() {
      try {
        const supabase = createClient();

        const { data: authData } = await supabase.auth.getUser();

        if (!active) return;

        if (!authData.user) {
          setTrackedReady(true);
          return;
        }

        const userId = authData.user.id;

        const [history, progress, watchlist] = await Promise.all([
          supabase
            .from("watch_history")
            .select("movie_id, content_type")
            .eq("user_id", userId),

          supabase
            .from("show_progress")
            .select("show_id, content_type, status")
            .eq("user_id", userId),

          supabase
            .from("watchlist")
            .select("movie_id, content_type")
            .eq("user_id", userId),
        ]);

        if (!active) return;

        const movies = new Set<number>();
        const shows = new Set<number>();

        (history.data || []).forEach((item) => {
          if (item.content_type === "movie") movies.add(item.movie_id);
        });

        (progress.data || []).forEach((item) => {
          // "unwatched" means the user did not really track it
          if (item.status !== "unwatched") shows.add(item.show_id);
        });

        (watchlist.data || []).forEach((item) => {
          if (item.content_type === "movie") {
            movies.add(item.movie_id);
          } else {
            shows.add(item.movie_id);
          }
        });

        setTracked({ movies, shows });
      } catch {
        // If this fails we simply show every title.
      } finally {
        if (active) setTrackedReady(true);
      }
    }

    loadTracked();

    return () => {
      active = false;
    };
  }, []);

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

  const openItem = (item: Content) => {
    router.push(category === "movie" ? `/movies/${item.id}` : `/tv/${item.id}`);
  };

  const yearOf = (item: Content) =>
    item.release_date ? item.release_date.substring(0, 4) : "N/A";

  const ratingOf = (item: Content) => Number(item.rating || 0).toFixed(1);

  const isSearching = search.trim().length > 0;

  const isTracked = (item: Content) =>
    category === "movie"
      ? tracked.movies.has(item.id)
      : tracked.shows.has(item.id);

  // Browsing hides tracked titles. Searching shows everything.
  const visible = isSearching
    ? contents
    : contents.filter((item) => !isTracked(item));

  const hiddenCount = contents.length - visible.length;

  const busy = loading || !trackedReady;

  const featured =
    !isSearching && !busy && !error && visible.length > 0 ? visible[0] : null;
  const shelf = featured ? visible.slice(1) : visible;

  const gridClass =
    "grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 md:gap-x-6 lg:grid-cols-4 xl:grid-cols-5";

  return (
    <main className="min-h-screen bg-transparent text-ivory">
      <div className="mx-auto max-w-[1400px] px-5 py-10 md:px-10 md:py-14">
        {/* PAGE TITLE */}

        <header>
          <p className="font-mono text-[11px] uppercase tracking-label text-tan">
            Your entertainment universe
          </p>
          <h1 className="mt-3 font-display text-5xl leading-none md:text-6xl">
            Discover
          </h1>
        </header>

        {/* FEATURED SCREEN */}

        {featured && (
          <section
            aria-label="Featured title"
            className="relative mt-10 overflow-hidden rounded-sm border border-rule bg-umber"
          >
            {featured.backdrop_path && (
              <img
                src={`https://image.tmdb.org/t/p/w1280${featured.backdrop_path}`}
                alt=""
                className="absolute inset-0 h-full w-full object-cover opacity-40"
              />
            )}
            <div className="absolute inset-0 bg-oxblood/15" />
            <div className="absolute inset-0 bg-gradient-to-r from-charcoal via-charcoal/75 to-transparent" />

            <div className="relative flex items-end justify-between gap-8 p-6 md:p-12">
              <div className="max-w-xl py-4 md:py-10">
                <p className="font-mono text-[11px] uppercase tracking-label text-copper">
                  Now showing
                </p>
                <h2 className="mt-4 font-display text-4xl leading-tight md:text-5xl">
                  {featured.title}
                </h2>
                <p className="mt-4 font-mono text-xs uppercase tracking-label text-tan">
                  {yearOf(featured)} · {ratingOf(featured)} / 10
                </p>
                {featured.overview && (
                  <p className="mt-5 line-clamp-2 text-sm leading-7 text-ivory/80">
                    {featured.overview}
                  </p>
                )}

                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <button
                    onClick={() => openItem(featured)}
                    className="rounded-sm bg-copper px-5 py-3 text-xs font-semibold uppercase tracking-label text-charcoal transition-colors duration-200 ease-soft hover:bg-copper-hover active:bg-copper-active"
                  >
                    View details
                  </button>
                  <ContentTracker
                    contentType={category}
                    contentId={featured.id}
                    compact
                  />
                </div>
              </div>

              {featured.poster_path && (
                <div
                  onClick={() => openItem(featured)}
                  className="tilt hidden w-44 shrink-0 cursor-pointer overflow-hidden rounded-sm border border-rule shadow-lift lg:block"
                >
                  <img
                    src={`https://image.tmdb.org/t/p/w500${featured.poster_path}`}
                    alt={featured.title}
                    className="aspect-[2/3] w-full object-cover"
                  />
                </div>
              )}
            </div>
          </section>
        )}

        {/* CATEGORY TABS */}

        <section className="mt-14">
          <div
            role="group"
            aria-label="Category"
            className="flex flex-wrap gap-x-8 border-b border-rule"
          >
            {categories.map((item) => {
              const active = category === item.value;
              return (
                <button
                  key={item.value}
                  onClick={() => setCategory(item.value)}
                  aria-pressed={active}
                  className={`relative pb-3 text-xs font-medium uppercase tracking-label transition-colors duration-200 ease-soft ${
                    active ? "text-ivory" : "text-tan hover:text-ivory"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-px h-0.5 bg-copper" />
                  )}
                </button>
              );
            })}
          </div>

          {/* SEARCH */}

          <div className="relative mt-8 max-w-xl">
            <span
              aria-hidden="true"
              className="absolute left-0 top-1/2 -translate-y-1/2 text-lg text-tan"
            >
              ⌕
            </span>
            <input
              id="content-search"
              aria-label={`Search ${categoryName}`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${categoryName.toLowerCase()}...`}
              className="w-full border-0 border-b border-rule bg-transparent py-3 pl-8 pr-2 text-sm text-ivory outline-none transition-colors duration-200 placeholder:text-tan/60 focus:border-copper"
            />
          </div>
        </section>

        {/* RESULTS */}

        <section className="mt-12">
          {busy && (
            <>
              <p role="status" className="sr-only">
                Loading
              </p>
              <div className={gridClass} aria-hidden="true">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i}>
                    <div className="sp-skeleton aspect-[2/3] rounded-sm bg-leather" />
                    <div className="sp-skeleton mt-3 h-3 w-3/4 rounded-sm bg-leather" />
                    <div className="sp-skeleton mt-2 h-3 w-1/3 rounded-sm bg-leather" />
                  </div>
                ))}
              </div>
            </>
          )}

          {!busy && error && (
            <p role="alert" className="py-16 text-center text-sm text-[#E07A85]">
              {error}
            </p>
          )}

          {!busy && !error && visible.length > 0 && (
            <>
              <div className="mb-8 flex flex-wrap items-baseline justify-between gap-3 border-b border-rule pb-4">
                <h2 className="font-display text-3xl">
                  {isSearching ? "Search results" : `Popular ${categoryName}`}
                </h2>
                <p className="font-mono text-[11px] uppercase tracking-label text-tan">
                  {visible.length} titles
                  {hiddenCount > 0 && ` · ${hiddenCount} hidden`} · TMDB
                </p>
              </div>

              <div className={gridClass}>
                {shelf.map((item) => (
                  <article
                    key={`${category}-${item.id}`}
                    onClick={() => openItem(item)}
                    className="reveal group min-w-0 cursor-pointer"
                  >
                    <div
                      role="link"
                      tabIndex={0}
                      aria-label={`Open ${item.title}`}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") openItem(item);
                      }}
                      className="tilt relative aspect-[2/3] overflow-hidden rounded-sm border border-rule bg-leather shadow-poster hover:shadow-lift"
                    >
                      {item.poster_path ? (
                        <img
                          src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                          alt={item.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center p-4 text-center text-xs text-tan">
                          No poster available
                        </div>
                      )}
                    </div>

                    <div className="pt-3">
                      <h3 className="truncate text-sm font-semibold text-ivory transition-colors duration-200 group-hover:text-copper">
                        {item.title}
                      </h3>
                      <p className="mt-1 font-mono text-[11px] uppercase tracking-label text-tan">
                        {yearOf(item)} · {ratingOf(item)}
                      </p>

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
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {!busy && !error && visible.length === 0 && (
            <div className="py-20 text-center">
              <h2 className="font-display text-3xl">
                {contents.length > 0
                  ? "You have tracked everything here."
                  : "Your next favourite is waiting."}
              </h2>
              <p className="mt-3 text-sm text-tan">
                {contents.length > 0
                  ? "Refresh the page for a new set of titles, or try another category."
                  : "No titles found. Try another search or category."}
              </p>
            </div>
          )}
        </section>

        {/* FOOTER */}

        <footer className="mt-24 border-t border-rule pt-8 text-center">
          <p className="font-display text-2xl uppercase tracking-[0.08em]">
            Anishverse
          </p>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-label text-tan">
            Your personal entertainment universe
          </p>
        </footer>
      </div>
    </main>
  );
}