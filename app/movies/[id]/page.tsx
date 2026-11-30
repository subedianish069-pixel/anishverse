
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

function LoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#05070d] text-blue-400">
      ANISHVERSE IS PREPARING YOUR EXPERIENCE...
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

  useEffect(() => {
    if (!id) return;

    async function fetchMovie() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`/api/movie/${encodeURIComponent(id)}`);

        if (!response.ok) {
          throw new Error("Movie not found.");
        }

        const data = await response.json();
        setMovie(data);
      } catch {
        setError("Unable to load movie details.");
      } finally {
        setLoading(false);
      }
    }

    fetchMovie();
  }, [id]);

  if (loading) return <LoadingScreen />;

  if (error || !movie) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#05070d] text-white">
        <h1 className="text-3xl font-black text-blue-400">ANISHVERSE</h1>
        <p className="text-red-400">{error || "Movie not found."}</p>
        <button
          onClick={() => router.push("/")}
          className="rounded-xl bg-blue-500 px-6 py-3 font-bold transition hover:bg-blue-600"
        >
          Back to ANISHVERSE
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#05070d] text-white">

      {/* CINEMATIC HERO */}

      <section className="relative min-h-[780px]">

        {movie.backdrop_path && (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url(https://image.tmdb.org/t/p/original${movie.backdrop_path})`,
            }}
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-r from-[#05070d] via-[#05070d]/85 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#05070d] via-transparent to-[#05070d]/40" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#05070d]" />

        <div className="relative z-10 mx-auto flex min-h-[780px] max-w-[1500px] flex-col justify-center px-6 pb-24 pt-8 md:px-16">

          <button
            onClick={() => router.push("/")}
            className="mb-20 w-fit text-sm font-semibold tracking-wider text-blue-400 transition hover:text-white"
          >
            ← BACK TO ANISHVERSE
          </button>

          <div className="max-w-3xl">

            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-md border border-blue-400/30 bg-blue-500/10 px-3 py-1.5 text-xs font-bold tracking-[0.2em] text-blue-300">
                ANISHVERSE ORIGINAL DATABASE
              </span>

              <span className="text-xs font-bold tracking-[0.2em] text-slate-400">
                FEATURE FILM
              </span>
            </div>

            <h1 className="mt-8 text-5xl font-black leading-tight tracking-tight md:text-7xl lg:text-8xl">
              {movie.title}
            </h1>

            {movie.tagline && (
              <p className="mt-5 text-lg italic text-slate-300 md:text-xl">
                {movie.tagline}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-5 text-sm text-slate-300">

              <span>
                {movie.release_date?.substring(0, 4) || "Unknown"}
              </span>

              <span className="font-bold text-yellow-400">
                ★ {Number(movie.vote_average || 0).toFixed(1)}
                <span className="font-normal text-slate-400"> / 10</span>
              </span>

              <span>
                {movie.runtime > 0 ? `${movie.runtime} Minutes` : "Runtime unknown"}
              </span>

              <span>
                {Number(movie.vote_count || 0).toLocaleString()} Votes
              </span>

            </div>

            <div className="mt-7 flex flex-wrap gap-2">
              {movie.genres?.map((genre) => (
                <span
                  key={genre.id}
                  className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-slate-200 backdrop-blur-md"
                >
                  {genre.name}
                </span>
              ))}
            </div>

            <p className="mt-9 max-w-2xl text-sm leading-8 text-slate-300 md:text-base">
              {movie.overview || "No description available."}
            </p>

            <div className="mt-9 flex flex-wrap gap-4">

              <a
                href="#details"
                className="rounded-lg bg-blue-500 px-8 py-4 text-sm font-bold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-600"
              >
                Explore Movie
              </a>

              {movie.imdb_id && (
                <a
                  href={`https://www.imdb.com/title/${movie.imdb_id}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-white/20 bg-white/5 px-8 py-4 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/10"
                >
                  View on IMDb ↗
                </a>
              )}

            </div>

          </div>
        </div>

        {movie.poster_path && (
          <div className="absolute bottom-12 right-12 hidden w-48 rotate-2 overflow-hidden rounded-xl border border-white/10 shadow-2xl shadow-black/60 xl:block">
            <img
              src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
              alt={movie.title}
              className="w-full"
            />
          </div>
        )}

      </section>

      {/* QUICK INFORMATION */}

      <section className="relative z-20 mx-auto -mt-10 grid max-w-7xl grid-cols-2 gap-4 px-6 md:grid-cols-4 md:px-12">

        <InfoCard
          label="RELEASE YEAR"
          value={movie.release_date?.substring(0, 4) || "Unknown"}
        />

        <InfoCard
          label="RUNTIME"
          value={movie.runtime > 0 ? `${movie.runtime} min` : "Unknown"}
        />

        <InfoCard
          label="MOVIE STATUS"
          value={movie.status || "Unknown"}
        />

        <InfoCard
          label="TMDB RATING"
          value={`${Number(movie.vote_average || 0).toFixed(1)} / 10`}
        />

      </section>

      {/* MOVIE DETAILS */}

      <section
        id="details"
        className="mx-auto max-w-7xl scroll-mt-10 px-6 py-24 md:px-12"
      >

        <SectionHeading
          eyebrow="DISCOVER THE STORY"
          title="About the Movie"
        />

        <div className="mt-10 grid gap-10 md:grid-cols-[280px_1fr]">

          {movie.poster_path ? (
            <img
              src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`}
              alt={movie.title}
              className="w-full max-w-[280px] rounded-xl border border-white/10 shadow-2xl shadow-black/50"
            />
          ) : (
            <div className="flex h-96 w-full max-w-[280px] items-center justify-center rounded-xl bg-[#111c30] text-blue-400">
              Poster unavailable
            </div>
          )}

          <div>
            <h3 className="text-2xl font-bold">{movie.title}</h3>

            <p className="mt-5 max-w-3xl text-sm leading-8 text-slate-300 md:text-base">
              {movie.overview || "No description available."}
            </p>

            {movie.release_date && (
              <p className="mt-6 text-sm text-slate-400">
                Release Date: {movie.release_date}
              </p>
            )}

            {movie.original_title && (
              <p className="mt-4 text-sm text-slate-400">
                Original Title: {movie.original_title}
              </p>
            )}

            <p className="mt-4 text-sm text-slate-400">
              Original Language: {movie.original_language?.toUpperCase() || "Unknown"}
            </p>

          </div>
        </div>

      </section>
		<section className="mx-auto max-w-7xl px-6 pb-20 md:px-12">
       			 <ContentTracker contentType="movie" contentId={movie.id} />
    				  </section>

      {/* PRODUCTION DETAILS */}

      <section className="bg-[#080c15] py-24">

        <div className="mx-auto max-w-7xl px-6 md:px-12">

          <SectionHeading
            eyebrow="BEHIND THE SCENES"
            title="Production Details"
          />

          <div className="mt-10 grid gap-5 sm:grid-cols-2">

            <DetailCard title="Production Companies">
              {movie.production_companies?.map((item) => (
                <p key={item.id}>{item.name}</p>
              ))}
            </DetailCard>

            <DetailCard title="Production Countries">
              {movie.production_countries?.map((item) => (
                <p key={item.iso_3166_1}>{item.name}</p>
              ))}
            </DetailCard>

            <DetailCard title="Languages">
              {movie.spoken_languages?.map((item) => (
                <p key={item.english_name}>{item.english_name}</p>
              ))}
            </DetailCard>

            <DetailCard title="Financial Information">
              <p>Budget: {movie.budget > 0 ? `$${movie.budget.toLocaleString()}` : "Unavailable"}</p>
              <p>Revenue: {movie.revenue > 0 ? `$${movie.revenue.toLocaleString()}` : "Unavailable"}</p>
            </DetailCard>

          </div>

        </div>

      </section>

      {/* FOOTER */}

      <footer className="border-t border-white/10 bg-[#03050a] px-6 py-12 text-center">

        <h2 className="text-2xl font-black tracking-[0.3em] text-blue-400">
          ANISHVERSE
        </h2>

        <p className="mt-4 text-xs tracking-widest text-slate-600">
          YOUR PERSONAL ENTERTAINMENT UNIVERSE
        </p>

        <button
          onClick={() => router.push("/")}
          className="mt-7 text-sm text-blue-400 transition hover:text-white"
        >
          Return to Homepage ↑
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
      <p className="text-xs font-bold tracking-[0.3em] text-blue-400">
        {eyebrow}
      </p>

      <h2 className="mt-4 text-3xl font-black md:text-4xl">
        {title}
      </h2>

      <div className="mt-5 h-1 w-16 rounded-full bg-blue-500" />
    </div>
  );
}

function InfoCard({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#0c1220]/90 p-5 backdrop-blur-xl">
      <p className="text-[10px] font-bold tracking-[0.2em] text-slate-500">
        {label}
      </p>

      <p className="mt-3 text-xl font-black text-blue-400">
        {value}
      </p>
    </div>
  );
}

function DetailCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const hasContent = Array.isArray(children)
    ? children.length > 0
    : Boolean(children);

  return (
    <div className="rounded-xl border border-white/10 bg-[#0c1220] p-7">
      <h3 className="mb-5 text-lg font-bold text-blue-400">
        {title}
      </h3>

      <div className="space-y-3 text-sm text-slate-300">
        {hasContent ? children : (
          <p className="text-slate-500">Information unavailable.</p>
        )}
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
