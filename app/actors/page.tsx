
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ContentTracker from "@/components/ContentTracker";

type Actor = {
  id: number;
  name: string;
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
    const timer = setTimeout(async () => {
      if (selectedActor) return;

      setLoading(true);
      setError("");

      try {
        const endpoint = search.trim()
          ? `/api/actors?query=${encodeURIComponent(search)}`
          : "/api/actors";

        const response = await fetch(endpoint);

        if (!response.ok) {
          throw new Error("Unable to load actors.");
        }

        const data = await response.json();
        setActors(data.results || []);
      } catch {
        setError("Something went wrong while loading actors.");
      } finally {
        setLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [search, selectedActor]);

  async function openActor(actor: Actor) {
    setSelectedActor(actor);
    setCredits([]);
    setFilter("all");
    setCreditsLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/actors?personId=${actor.id}`
      );

      if (!response.ok) {
        throw new Error("Unable to load filmography.");
      }

      const data = await response.json();

      const uniqueCredits = Array.from(
        new Map(
          (data.cast || [])
            .filter(
              (item: Credit) =>
                item.media_type === "movie" ||
                item.media_type === "tv"
            )
            .map((item: Credit) => [
              `${item.media_type}-${item.id}`,
              item,
            ])
        ).values()
      ) as Credit[];

      const sortedCredits = uniqueCredits.sort(
        (a, b) => b.vote_average - a.vote_average
      );

      setCredits(sortedCredits);
    } catch {
      setError("Unable to load this actor's movies and shows.");
    } finally {
      setCreditsLoading(false);
    }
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
          {selectedActor && (
            <button
              onClick={() => {
                setSelectedActor(null);
                setCredits([]);
                setSearch("");
                setError("");
              }}
              className="mb-8 text-sm font-semibold text-blue-400 hover:text-blue-300"
            >
              ← BACK TO ACTORS
            </button>
          )}

          <p className="text-xs font-bold tracking-[0.35em] text-blue-400">
            {selectedActor
              ? "EXPLORE FILMOGRAPHY"
              : "THE PEOPLE BEHIND THE STORIES"}
          </p>

          <h1 className="mt-3 text-4xl font-black tracking-tight md:text-6xl">
            {selectedActor ? selectedActor.name.toUpperCase() : "ACTORS"}
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-6 text-slate-400">
            {selectedActor
              ? "Explore movies and television shows featuring this actor."
              : "Discover actors and explore the movies and shows they've appeared in."}
          </p>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-10 md:px-12">
        {!selectedActor ? (
          <>
            <div className="mb-10">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search actor names..."
                className="w-full rounded-xl border border-white/10 bg-[#0b101c] px-5 py-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-blue-500"
              />
            </div>

            {loading ? (
              <p className="py-20 text-center text-slate-400">
                Loading actors...
              </p>
            ) : error ? (
              <p className="py-20 text-center text-red-400">
                {error}
              </p>
            ) : actors.length === 0 ? (
              <p className="py-20 text-center text-slate-400">
                No actors found.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {actors.map((actor) => (
                  <button
                    key={actor.id}
                    onClick={() => openActor(actor)}
                    className="rounded-xl border border-white/10 bg-[#0b101c] p-6 text-left transition hover:-translate-y-1 hover:border-blue-500/50 hover:bg-[#101a2b]"
                  >
                    <span className="block text-base font-bold text-white">
                      {actor.name}
                    </span>

                    <span className="mt-3 block text-[10px] font-bold tracking-widest text-blue-400">
                      VIEW FILMOGRAPHY →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="mb-8 flex flex-wrap gap-3">
              {[
                { label: "ALL", value: "all" },
                { label: "MOVIES", value: "movie" },
                { label: "TV SHOWS", value: "tv" },
              ].map((item) => (
                <button
                  key={item.value}
                  onClick={() => setFilter(item.value as FilterType)}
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

            {creditsLoading ? (
              <p className="py-20 text-center text-slate-400">
                Loading filmography...
              </p>
            ) : error ? (
              <p className="py-20 text-center text-red-400">
                {error}
              </p>
            ) : filteredCredits.length === 0 ? (
              <p className="py-20 text-center text-slate-400">
                No titles found.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {filteredCredits.map((item) => {
                  const isMovie = item.media_type === "movie";
                  const contentType = getContentType(item);

                  return (
                    <div
                      key={`${item.media_type}-${item.id}`}
                      className="group overflow-hidden rounded-xl border border-white/10 bg-[#0b101c] transition hover:-translate-y-1 hover:border-blue-500/50"
                    >
                      <Link
                        href={
                          isMovie
                            ? `/movies/${item.id}`
                            : `/tv/${item.id}`
                        }
                        className="block"
                      >
                        <div className="relative aspect-[2/3] overflow-hidden bg-[#111827]">
                          {item.poster_path ? (
                            <img
                              src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                              alt={item.title || item.name || "Poster"}
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-xs text-slate-500">
                              NO POSTER
                            </div>
                          )}
                        </div>

                        <div className="p-3">
                          <h3 className="line-clamp-1 text-sm font-bold">
                            {item.title || item.name}
                          </h3>

                          <p className="mt-1 text-xs text-slate-500">
                            {(item.release_date || item.first_air_date || "").slice(0, 4) || "Unknown year"}
                          </p>

                          <p className="mt-2 line-clamp-1 text-xs text-blue-400">
                            {item.character || "Cast"}
                          </p>

                          <div className="mt-3 flex justify-between text-[10px] font-bold uppercase">
                            <span className="text-slate-400">
                              {item.media_type}
                            </span>

                            <span className="text-yellow-400">
                              ★ {item.vote_average.toFixed(1)}
                            </span>
                          </div>
                        </div>
                      </Link>

                      <div className="border-t border-white/10 p-3">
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
          </>
        )}
      </section>
    </main>
  );
}
