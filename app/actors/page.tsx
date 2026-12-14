"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ContentTracker from "@/components/ContentTracker";

type Actor = {
  id: number;
  name: string;
  profile_path?: string | null;
};

type Credit = {
  id: number;
  title?: string;
  name?: string;
  media_type: "movie" | "tv";
  poster_path: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average: number;
  character?: string;
  original_language?: string;
  genre_ids?: number[];
};

type FilterType = "all" | "movie" | "tv";

// ---------- Memory (fast loading) ----------
// Actor lists (by search word) and filmographies (by actor) are remembered
// while you use the site, so going back shows them instantly.
const actorListMemory = new Map<string, Actor[]>();
const filmographyMemory = new Map<number, Credit[]>();

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

export default function ActorsPage() {
  const [actors, setActors] = useState<Actor[]>([]);
  const [search, setSearch] = useState("");
  const [selectedActor, setSelectedActor] = useState<Actor | null>(null);
  const [credits, setCredits] = useState<Credit[]>([]);
  const [filter, setFilter] = useState<FilterType>("all");
  const [loading, setLoading] = useState(true);
  const [creditsLoading, setCreditsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (selectedActor) return;

    const key = search.trim().toLowerCase();
    const cached = actorListMemory.get(key);

    // Remembered list: show it straight away
    if (cached) {
      setActors(cached);
      setError("");
      setLoading(false);
      return;
    }

    let cancelled = false;

    const timer = setTimeout(
      async () => {
        setLoading(true);
        setError("");

        try {
          const endpoint = key
            ? `/api/actors?query=${encodeURIComponent(search.trim())}`
            : "/api/actors";

          const response = await fetch(endpoint);

          if (!response.ok) {
            throw new Error("Unable to load actors.");
          }

          const data = await response.json();
          const results: Actor[] = data.results || [];

          actorListMemory.set(key, results);

          if (!cancelled) setActors(results);
        } catch {
          if (!cancelled) {
            setError("Something went wrong while loading actors.");
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
      },
      key ? 400 : 0
    );

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, selectedActor]);

  async function openActor(actor: Actor) {
    setSelectedActor(actor);
    setFilter("all");
    setError("");

    // Remembered filmography: show it straight away
    const cached = filmographyMemory.get(actor.id);
    if (cached) {
      setCredits(cached);
      setCreditsLoading(false);
      return;
    }

    setCredits([]);
    setCreditsLoading(true);

    try {
      const response = await fetch(`/api/actors?personId=${actor.id}`);

      if (!response.ok) {
        throw new Error("Unable to load filmography.");
      }

      const data = await response.json();

      const uniqueCredits = Array.from(
        new Map(
          (data.cast || [])
            .filter(
              (item: Credit) =>
                item.media_type === "movie" || item.media_type === "tv"
            )
            .map((item: Credit) => [`${item.media_type}-${item.id}`, item])
        ).values()
      ) as Credit[];

      const sortedCredits = uniqueCredits.sort(
        (a, b) => (b.vote_average || 0) - (a.vote_average || 0)
      );

      filmographyMemory.set(actor.id, sortedCredits);
      setCredits(sortedCredits);
    } catch {
      setError("Unable to load this actor's movies and shows.");
    } finally {
      setCreditsLoading(false);
    }
  }

  function backToActors() {
    setSelectedActor(null);
    setCredits([]);
    setSearch("");
    setError("");
  }

  function getContentType(item: Credit) {
    if (item.media_type === "movie") return "movie";

    if (
      item.original_language === "ja" &&
      (item.genre_ids || []).includes(16)
    ) {
      return "anime";
    }

    if (item.original_language === "ko") {
      return "kdrama";
    }

    return "tv";
  }

  const filteredCredits = credits.filter((item) => {
    if (filter === "all") return true;
    return item.media_type === filter;
  });

  const creditCounts: Record<FilterType, number> = {
    all: credits.length,
    movie: credits.filter((item) => item.media_type === "movie").length,
    tv: credits.filter((item) => item.media_type === "tv").length,
  };

  const creditFilters: { label: string; value: FilterType }[] = [
    { label: "All", value: "all" },
    { label: "Movies", value: "movie" },
    { label: "TV Shows", value: "tv" },
  ];

  const actorGrid =
    "grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 md:grid-cols-4 md:gap-x-6 lg:grid-cols-5";
  const creditGrid =
    "grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 md:grid-cols-4 md:gap-x-6 lg:grid-cols-5 xl:grid-cols-6";

  return (
    <main className="min-h-screen bg-transparent text-ivory">
      <div className="mx-auto max-w-[1400px] px-5 py-10 md:px-10 md:py-14">
        {/* HEADER */}

        {!selectedActor ? (
          <header>
            <Link
              href="/"
              className="font-mono text-[11px] uppercase tracking-label text-tan transition-colors duration-200 hover:text-copper"
            >
              ← Discover
            </Link>

            <p className="mt-8 font-mono text-[11px] uppercase tracking-label text-tan">
              The people behind the stories
            </p>
            <h1 className="mt-3 font-display text-5xl leading-none md:text-6xl">
              Actors
            </h1>

            <div className="relative mt-10 max-w-xl">
              <span
                aria-hidden="true"
                className="absolute left-0 top-1/2 -translate-y-1/2 text-lg text-tan"
              >
                ⌕
              </span>
              <input
                type="text"
                aria-label="Search actor names"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search actor names..."
                className="w-full border-0 border-b border-rule bg-transparent py-3 pl-8 pr-2 text-sm text-ivory outline-none transition-colors duration-200 placeholder:text-tan/60 focus:border-copper"
              />
            </div>
          </header>
        ) : (
          <header>
            <button
              onClick={backToActors}
              className="font-mono text-[11px] uppercase tracking-label text-tan transition-colors duration-200 hover:text-copper"
            >
              ← All actors
            </button>

            <div className="mt-8 flex items-end gap-6 md:gap-8">
              <div className="w-28 shrink-0 overflow-hidden rounded-sm border border-rule bg-leather shadow-poster md:w-40">
                {selectedActor.profile_path ? (
                  <img
                    src={`https://image.tmdb.org/t/p/w500${selectedActor.profile_path}`}
                    alt={selectedActor.name}
                    className="aspect-[2/3] w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-[2/3] w-full items-center justify-center bg-umber font-display text-4xl text-tan">
                    {initialsOf(selectedActor.name)}
                  </div>
                )}
              </div>

              <div className="min-w-0 pb-1">
                <p className="font-mono text-[11px] uppercase tracking-label text-tan">
                  Filmography
                </p>
                <h1 className="mt-3 font-display text-4xl leading-none md:text-6xl">
                  {selectedActor.name}
                </h1>
                {!creditsLoading && credits.length > 0 && (
                  <p className="mt-4 font-mono text-xs uppercase tracking-label text-tan">
                    {credits.length} {credits.length === 1 ? "credit" : "credits"}
                  </p>
                )}
              </div>
            </div>
          </header>
        )}

        {/* CONTENT */}

        <section className="mt-12">
          {!selectedActor ? (
            <>
              {loading ? (
                <>
                  <p role="status" className="sr-only">
                    Loading actors
                  </p>
                  <div className={actorGrid} aria-hidden="true">
                    {Array.from({ length: 10 }).map((_, i) => (
                      <div key={i}>
                        <div className="sp-skeleton aspect-[2/3] rounded-sm bg-leather" />
                        <div className="sp-skeleton mt-3 h-3 w-2/3 rounded-sm bg-leather" />
                      </div>
                    ))}
                  </div>
                </>
              ) : error ? (
                <p
                  role="alert"
                  className="py-16 text-center text-sm text-[#E07A85]"
                >
                  {error}
                </p>
              ) : actors.length === 0 ? (
                <p className="py-16 text-center text-sm text-tan">
                  No actors found.
                </p>
              ) : (
                <div className={actorGrid}>
                  {actors.map((actor) => (
                    <button
                      key={actor.id}
                      onClick={() => openActor(actor)}
                      className="reveal group block min-w-0 text-left"
                    >
                      <div className="tilt relative aspect-[2/3] overflow-hidden rounded-sm border border-rule bg-leather shadow-poster hover:shadow-lift">
                        {actor.profile_path ? (
                          <img
                            src={`https://image.tmdb.org/t/p/w500${actor.profile_path}`}
                            alt={actor.name}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center bg-umber font-display text-5xl text-tan">
                            {initialsOf(actor.name)}
                          </div>
                        )}
                      </div>

                      <div className="pt-3">
                        <h2 className="truncate font-display text-xl leading-tight text-ivory transition-colors duration-200 group-hover:text-copper">
                          {actor.name}
                        </h2>
                        <p className="mt-1 font-mono text-[10px] uppercase tracking-label text-copper">
                          Filmography →
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              {/* TABS WITH COUNTS */}

              <div
                role="group"
                aria-label="Filmography category"
                className="flex flex-wrap gap-x-1 gap-y-2 border-b border-rule"
              >
                {creditFilters.map((item) => {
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
                        {creditCounts[item.value]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-10">
                {creditsLoading ? (
                  <>
                    <p role="status" className="sr-only">
                      Loading filmography
                    </p>
                    <div className={creditGrid} aria-hidden="true">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <div key={i}>
                          <div className="sp-skeleton aspect-[2/3] rounded-sm bg-leather" />
                          <div className="sp-skeleton mt-3 h-3 w-3/4 rounded-sm bg-leather" />
                        </div>
                      ))}
                    </div>
                  </>
                ) : error ? (
                  <p
                    role="alert"
                    className="py-16 text-center text-sm text-[#E07A85]"
                  >
                    {error}
                  </p>
                ) : filteredCredits.length === 0 ? (
                  <p className="py-16 text-center text-sm text-tan">
                    No titles found.
                  </p>
                ) : (
                  <div className={creditGrid}>
                    {filteredCredits.map((item) => {
                      const isMovie = item.media_type === "movie";
                      const contentType = getContentType(item);

                      return (
                        <div
                          key={`${item.media_type}-${item.id}`}
                          className="reveal group min-w-0"
                        >
                          <Link
                            href={
                              isMovie ? `/movies/${item.id}` : `/tv/${item.id}`
                            }
                            className="block"
                          >
                            <div className="tilt relative aspect-[2/3] overflow-hidden rounded-sm border border-rule bg-leather shadow-poster hover:shadow-lift">
                              {item.poster_path ? (
                                <img
                                  src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                                  alt={item.title || item.name || "Poster"}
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
                                {item.title || item.name}
                              </h3>

                              <p className="mt-1 font-mono text-[11px] uppercase tracking-label text-tan">
                                {(
                                  item.release_date ||
                                  item.first_air_date ||
                                  ""
                                ).slice(0, 4) || "N/A"}{" "}
                                · {Number(item.vote_average || 0).toFixed(1)} ·{" "}
                                {isMovie ? "Movie" : "TV"}
                              </p>

                              {item.character && (
                                <p className="mt-2 truncate font-display text-base italic text-copper">
                                  as {item.character}
                                </p>
                              )}
                            </div>
                          </Link>

                          <div className="mt-1">
                            <ContentTracker
                              contentType={contentType}
                              contentId={item.id}
                              compact
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}