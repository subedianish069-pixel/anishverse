"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import ContentTracker from "@/components/ContentTracker";

type Movie = {
  id: number;
  title: string;
  overview: string;
  original_title: string;
  original_language: string;
  release_date: string;
  vote_average: number;
  vote_count: number;
  runtime: number;
  budget: number;
  revenue: number;
  status: string;
  tagline: string;
  genres: { id: number; name: string }[];
  poster_path: string | null;
  backdrop_path: string | null;
  imdb_id: string | null;
  production_companies: { id: number; name: string }[];
  production_countries: { iso_3166_1: string; name: string }[];
  spoken_languages: { english_name: string }[];
};

// ---------- Memory (fast loading) ----------
// Movies you have opened are remembered while you use the site.
const movieMemory = new Map<string, Movie>();

function LoadingScreen() {
  return (
    <main className="min-h-screen bg-transparent text-ivory">
      <p role="status" className="sr-only">
        Loading movie
      </p>
      <div aria-hidden="true" className="mx-auto max-w-[1400px] px-5 py-14 md:px-10">
        <div className="sp-skeleton h-3 w-28 rounded-sm bg-leather" />
        <div className="sp-skeleton mt-20 h-3 w-40 rounded-sm bg-leather" />
        <div className="sp-skeleton mt-6 h-16 w-3/4 max-w-xl rounded-sm bg-leather" />
        <div className="sp-skeleton mt-6 h-3 w-64 rounded-sm bg-leather" />
        <div className="sp-skeleton mt-10 h-24 w-full max-w-2xl rounded-sm bg-leather" />
      </div>
    </main>
  );
}

function MovieDetailsContent() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [movie, setMovie] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function goBack() {
    // Go back to the page you came from. If there is none, go to Discover.
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }

  useEffect(() => {
    if (!id) return;

    const cached = movieMemory.get(id);
    if (cached) {
      setMovie(cached);
      setError("");
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchMovie() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`/api/movie/${encodeURIComponent(id)}`);

        if (!response.ok) {
          throw new Error("Movie not found.");
        }

        const data = await response.json();
        movieMemory.set(id, data);

        if (!cancelled) setMovie(data);
      } catch {
        if (!cancelled) setError("Unable to load movie details.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchMovie();

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <LoadingScreen />;

  if (error || !movie) {
    return (
      <main className="flex min-h-[70vh] flex-col items-center justify-center gap-5 bg-transparent px-5 text-center text-ivory">
        <h1 className="font-display text-4xl">Anishverse</h1>
        <p role="alert" className="text-sm text-[#E07A85]">
          {error || "Movie not found."}
        </p>
        <button
          onClick={() => router.push("/")}
          className="rounded-sm bg-copper px-6 py-3 text-xs font-semibold uppercase tracking-label text-charcoal transition-colors duration-200 ease-soft hover:bg-copper-hover active:bg-copper-active"
        >
          Back to Discover
        </button>
      </main>
    );
  }

  const year = movie.release_date?.substring(0, 4) || "Unknown";
  const rating = Number(movie.vote_average || 0).toFixed(1);
  const genreLine = (movie.genres || []).map((g) => g.name).join(" / ");

  return (
    <main className="min-h-screen overflow-hidden bg-transparent text-ivory">
      {/* HERO */}

      <section className="relative min-h-[640px] border-b border-rule">
        {movie.backdrop_path && (
          <img
            src={`https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
        )}
        <div className="absolute inset-0 bg-oxblood/15" />
        <div className="absolute inset-0 bg-gradient-to-r from-charcoal via-charcoal/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-transparent to-transparent" />

        <div className="relative z-10 mx-auto flex min-h-[640px] max-w-[1400px] flex-col justify-between px-5 pb-16 pt-8 md:px-10">
          <button
            onClick={goBack}
            className="w-fit font-mono text-[11px] uppercase tracking-label text-tan transition-colors duration-200 hover:text-copper"
          >
            ← Back
          </button>

          <div className="mt-16 max-w-3xl">
            <p className="font-mono text-[11px] uppercase tracking-label text-copper">
              Now showing · Feature film
            </p>

            <h1 className="mt-5 font-display text-5xl leading-[1.02] md:text-7xl">
              {movie.title}
            </h1>

            {movie.tagline && (
              <p className="mt-4 font-display text-xl italic text-copper md:text-2xl">
                {movie.tagline}
              </p>
            )}

            <p className="mt-6 font-mono text-xs uppercase tracking-label text-tan">
              {year} · {rating} / 10 ·{" "}
              {movie.runtime > 0 ? `${movie.runtime} min` : "Runtime unknown"} ·{" "}
              {Number(movie.vote_count || 0).toLocaleString()} votes
            </p>

            {genreLine && (
              <p className="mt-3 font-mono text-xs uppercase tracking-label text-ivory/80">
                {genreLine}
              </p>
            )}

            <p className="mt-7 max-w-2xl text-sm leading-7 text-ivory/80 md:text-base md:leading-8">
              {movie.overview || "No description available."}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#details"
                className="rounded-sm bg-copper px-7 py-3.5 text-xs font-semibold uppercase tracking-label text-charcoal transition-colors duration-200 ease-soft hover:bg-copper-hover active:bg-copper-active"
              >
                Explore movie
              </a>

              {movie.imdb_id && (
                <a
                  href={`https://www.imdb.com/title/${movie.imdb_id}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-sm border border-rule px-7 py-3.5 text-xs font-semibold uppercase tracking-label text-ivory transition-colors duration-200 ease-soft hover:border-copper hover:text-copper"
                >
                  View on IMDb ↗
                </a>
              )}
            </div>
          </div>
        </div>

        {movie.poster_path && (
          <div className="tilt absolute bottom-12 right-12 hidden w-48 overflow-hidden rounded-sm border border-rule shadow-lift xl:block">
            <img
              src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
              alt={movie.title}
              className="w-full"
            />
          </div>
        )}
      </section>

      {/* QUICK FACTS */}

      <section className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="grid grid-cols-2 border-b border-rule md:grid-cols-4">
          <Fact label="Release year" value={year} first />
          <Fact
            label="Runtime"
            value={movie.runtime > 0 ? `${movie.runtime} min` : "Unknown"}
          />
          <Fact label="Status" value={movie.status || "Unknown"} />
          <Fact label="TMDB rating" value={`${rating} / 10`} />
        </div>
      </section>

      {/* ABOUT */}

      <section
        id="details"
        className="mx-auto max-w-[1400px] scroll-mt-20 px-5 py-20 md:px-10"
      >
        <SectionHeading eyebrow="Discover the story" title="About the movie" />

        <div className="mt-10 grid gap-10 md:grid-cols-[280px_1fr]">
          {movie.poster_path ? (
            <img
              src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
              alt={movie.title}
              className="w-full max-w-[280px] rounded-sm border border-rule shadow-poster"
            />
          ) : (
            <div className="flex h-96 w-full max-w-[280px] items-center justify-center rounded-sm border border-rule bg-umber text-sm text-tan">
              Poster unavailable
            </div>
          )}

          <div>
            <h3 className="font-display text-3xl">{movie.title}</h3>

            <p className="mt-5 max-w-3xl text-sm leading-8 text-ivory/80 md:text-base">
              {movie.overview || "No description available."}
            </p>

            <dl className="mt-8 max-w-md space-y-3 border-t border-rule pt-6 font-mono text-xs uppercase tracking-label">
              {movie.release_date && (
                <div className="flex justify-between gap-4">
                  <dt className="text-tan">Release date</dt>
                  <dd className="text-ivory">{movie.release_date}</dd>
                </div>
              )}
              {movie.original_title && (
                <div className="flex justify-between gap-4">
                  <dt className="text-tan">Original title</dt>
                  <dd className="text-right text-ivory">
                    {movie.original_title}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-tan">Original language</dt>
                <dd className="text-ivory">
                  {movie.original_language?.toUpperCase() || "Unknown"}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* TRACKER */}

      <section className="mx-auto max-w-[1400px] px-5 pb-20 md:px-10">
        <div className="max-w-xl">
          <ContentTracker contentType="movie" contentId={movie.id} />
        </div>
      </section>

      {/* PRODUCTION DETAILS */}

      <section className="border-t border-rule bg-umber/80 py-20">
        <div className="mx-auto max-w-[1400px] px-5 md:px-10">
          <SectionHeading
            eyebrow="Behind the scenes"
            title="Production details"
          />

          <div className="mt-10 grid gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            <DetailCard title="Production companies" first>
              {movie.production_companies?.map((item) => (
                <p key={item.id}>{item.name}</p>
              ))}
            </DetailCard>

            <DetailCard title="Production countries">
              {movie.production_countries?.map((item) => (
                <p key={item.iso_3166_1}>{item.name}</p>
              ))}
            </DetailCard>

            <DetailCard title="Languages">
              {movie.spoken_languages?.map((item) => (
                <p key={item.english_name}>{item.english_name}</p>
              ))}
            </DetailCard>

            <DetailCard title="Financial information">
              <p>
                Budget:{" "}
                {movie.budget > 0
                  ? `$${movie.budget.toLocaleString()}`
                  : "Unavailable"}
              </p>
              <p>
                Revenue:{" "}
                {movie.revenue > 0
                  ? `$${movie.revenue.toLocaleString()}`
                  : "Unavailable"}
              </p>
            </DetailCard>
          </div>
        </div>
      </section>

      {/* FOOTER */}

      <footer className="border-t border-rule px-5 py-12 text-center">
        <p className="font-display text-2xl uppercase tracking-[0.08em]">
          Anishverse
        </p>

        <p className="mt-2 font-mono text-[10px] uppercase tracking-label text-tan">
          Your personal entertainment universe
        </p>

        <button
          onClick={() => router.push("/")}
          className="mt-7 font-mono text-[11px] uppercase tracking-label text-copper transition-colors duration-200 hover:text-copper-hover"
        >
          Return to Discover ↑
        </button>
      </footer>
    </main>
  );
}

function SectionHeading({
  eyebrow,
  title,
}: {
  eyebrow: string;
  title: string;
}) {
  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-label text-copper">
        {eyebrow}
      </p>

      <h2 className="mt-3 font-display text-4xl leading-none md:text-5xl">
        {title}
      </h2>

      <div className="mt-5 h-0.5 w-16 bg-copper" />
    </div>
  );
}

function Fact({
  label,
  value,
  first = false,
}: {
  label: string;
  value: string | number;
  first?: boolean;
}) {
  return (
    <div
      className={`py-8 pr-4 ${
        first ? "" : "md:border-l md:border-rule md:pl-6"
      }`}
    >
      <p className="font-mono text-[11px] uppercase tracking-label text-tan">
        {label}
      </p>
      <p className="mt-3 font-display text-4xl leading-none text-ivory md:text-5xl">
        {value}
      </p>
    </div>
  );
}

function DetailCard({
  title,
  children,
  first = false,
}: {
  title: string;
  children: React.ReactNode;
  first?: boolean;
}) {
  const hasContent = Array.isArray(children)
    ? children.length > 0
    : Boolean(children);

  return (
    <div className={`${first ? "" : "lg:border-l lg:border-rule lg:pl-6"} pr-4`}>
      <h3 className="mb-4 font-display text-2xl text-ivory">{title}</h3>

      <div className="space-y-2 text-sm text-tan">
        {hasContent ? children : <p>Information unavailable.</p>}
      </div>
    </div>
  );
}

export default function MovieDetails() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <MovieDetailsContent />
    </Suspense>
  );
}