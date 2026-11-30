
import { Suspense } from "react";
import Link from "next/link";
import ContentTracker from "@/components/ContentTracker";

type Person = {
  id: number;
  name: string;
  character?: string;
  job?: string;
  profile_path: string | null;
};

type Episode = {
  id: number;
  name: string;
  episode_number: number;
  air_date: string;
  overview: string;
  vote_average: number;
  still_path: string | null;
};

type Season = {
  id: number;
  name: string;
  season_number: number;
  episode_count: number;
  overview: string;
  poster_path: string | null;
  episodes?: Episode[];
};

type TVShow = {
  id: number;
  name: string;
  overview: string;
  original_name: string;
  original_language: string;
  first_air_date: string;
  last_air_date: string;
  vote_average: number;
  vote_count: number;
  poster_path: string | null;
  backdrop_path: string | null;
  number_of_seasons: number;
  number_of_episodes: number;
  genres: { id: number; name: string }[];
  status: string;
  tagline: string;
  episode_run_time: number[];
  seasons: Season[];
  networks: { id: number; name: string; logo_path: string | null }[];
  production_companies: { id: number; name: string }[];
  production_countries: { name: string }[];
  spoken_languages: { english_name: string }[];
  credits?: {
    cast: Person[];
    crew: Person[];
  };
};

function LoadingScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#05070d] text-blue-400">
      Loading your universe...
    </main>
  );
}

export default function TVDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <TVDetails params={params} />
    </Suspense>
  );
}

async function TVDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const token = process.env.TMDB_ACCESS_TOKEN;

  if (!token) return <ErrorScreen message="TMDB token is missing." />;

  let show: TVShow;

  try {
    const response = await fetch(
      `https://api.themoviedb.org/3/tv/${encodeURIComponent(id)}?language=en-US&append_to_response=credits`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          accept: "application/json",
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return <ErrorScreen message="Could not find this TV show." />;
    }

    show = await response.json();

    show.seasons = await Promise.all(
      (show.seasons || []).map(async (season) => {
        try {
          const seasonResponse = await fetch(
            `https://api.themoviedb.org/3/tv/${id}/season/${season.season_number}?language=en-US`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                accept: "application/json",
              },
              cache: "no-store",
            }
          );

          if (seasonResponse.ok) return await seasonResponse.json();
        } catch {
          // Use the basic season information if details are unavailable.
        }

        return season;
      })
    );
  } catch {
    return <ErrorScreen message="Unable to connect to the TV database." />;
  }

  const isAnime =
    show.original_language === "ja" &&
    show.genres?.some((genre) => genre.id === 16);

  const isKDrama = show.original_language === "ko";

  const category = isAnime
    ? "ANIME"
    : isKDrama
      ? "K-DRAMA"
      : "TV SERIES";

  const directors =
    show.credits?.crew?.filter(
      (person) =>
        person.job === "Director" ||
        person.job === "Executive Producer"
    ) || [];

  const cast = show.credits?.cast?.slice(0, 12) || [];

  return (
    <main className="min-h-screen overflow-hidden bg-[#05070d] text-white">

      {/* CINEMATIC HERO */}

      <section className="relative min-h-[780px]">

        {show.backdrop_path && (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url(https://image.tmdb.org/t/p/original${show.backdrop_path})`,
            }}
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-r from-[#05070d] via-[#05070d]/85 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#05070d] via-transparent to-[#05070d]/40" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#05070d]" />

        <div className="relative z-10 mx-auto flex min-h-[780px] max-w-[1500px] flex-col justify-center px-6 pb-24 pt-8 md:px-16">

          <Link
            href="/"
            className="mb-20 w-fit text-sm font-semibold tracking-wider text-blue-400 transition hover:text-white"
          >
            ← BACK TO ANISHVERSE
          </Link>

          <div className="max-w-3xl">

            <div className="flex items-center gap-3">
              <span className="rounded-md border border-blue-400/30 bg-blue-500/10 px-3 py-1.5 text-xs font-bold tracking-[0.2em] text-blue-300">
                ANISHVERSE ORIGINAL DATABASE
              </span>

              <span className="text-xs font-bold tracking-[0.2em] text-slate-400">
                {category}
              </span>
            </div>

            <h1 className="mt-8 text-5xl font-black leading-tight tracking-tight md:text-7xl lg:text-8xl">
              {show.name}
            </h1>

            {show.tagline && (
              <p className="mt-5 text-lg italic text-slate-300 md:text-xl">
                {show.tagline}
              </p>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-5 text-sm text-slate-300">
              <span>{show.first_air_date?.substring(0, 4) || "Unknown"}</span>

              <span className="flex items-center gap-2 font-bold text-yellow-400">
                ★ {Number(show.vote_average || 0).toFixed(1)}
                <span className="font-normal text-slate-400">/ 10</span>
              </span>

              <span>{show.number_of_seasons} Seasons</span>
              <span>{show.number_of_episodes} Episodes</span>
            </div>

            <div className="mt-7 flex flex-wrap gap-2">
              {show.genres?.map((genre) => (
                <span
                  key={genre.id}
                  className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-slate-200 backdrop-blur-md"
                >
                  {genre.name}
                </span>
              ))}
            </div>

            <p className="mt-9 max-w-2xl text-sm leading-8 text-slate-300 md:text-base">
              {show.overview || "No description available."}
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="#seasons"
                className="rounded-lg bg-blue-500 px-8 py-4 text-sm font-bold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-600"
              >
                Explore Episodes
              </a>

              <a
                href="#cast"
                className="rounded-lg border border-white/20 bg-white/5 px-8 py-4 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/10"
              >
                Explore Cast
              </a>
            </div>

          </div>
        </div>

        {show.poster_path && (
          <div className="absolute bottom-12 right-12 hidden w-48 rotate-2 overflow-hidden rounded-xl border border-white/10 shadow-2xl shadow-black/60 xl:block">
            <img
              src={`https://image.tmdb.org/t/p/w500${show.poster_path}`}
              alt={show.name}
              className="w-full"
            />
          </div>
        )}

      </section>

      {/* QUICK INFORMATION */}

      <section className="relative z-20 mx-auto -mt-10 grid max-w-7xl grid-cols-2 gap-4 px-6 md:grid-cols-4 md:px-12">

        <InfoCard label="TOTAL SEASONS" value={show.number_of_seasons} />
        <InfoCard label="TOTAL EPISODES" value={show.number_of_episodes} />
        <InfoCard label="CURRENT STATUS" value={show.status || "Unknown"} />
        <InfoCard
          label="EPISODE LENGTH"
          value={
            show.episode_run_time?.length
              ? `${show.episode_run_time[0]} min`
              : "Unknown"
          }
        />

      </section>

      {/* CAST */}

      <section id="cast" className="mx-auto max-w-7xl scroll-mt-10 px-6 py-24 md:px-12">

        <SectionHeading eyebrow="THE PEOPLE BEHIND THE STORY" title="Cast & Crew" />

        <div className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">

          {cast.map((person) => (
            <div
              key={person.id}
              className="group overflow-hidden rounded-xl border border-white/10 bg-[#0b101c] transition duration-300 hover:-translate-y-2 hover:border-blue-400/50"
            >
              {person.profile_path ? (
                <img
                  src={`https://image.tmdb.org/t/p/w300${person.profile_path}`}
                  alt={person.name}
                  className="h-56 w-full object-cover transition duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-56 items-center justify-center bg-[#111c30] text-5xl text-blue-400">
                  {person.name.charAt(0)}
                </div>
              )}

              <div className="relative bg-[#0b101c] p-4">
                <h3 className="text-sm font-bold">{person.name}</h3>
                <p className="mt-2 text-xs text-slate-500">
                  {person.character || "Cast"}
                </p>
              </div>
            </div>
          ))}

        </div>

        {directors.length > 0 && (
          <div className="mt-12">
            <h3 className="text-xl font-bold">Directors & Producers</h3>

            <div className="mt-5 flex flex-wrap gap-3">
              {directors.slice(0, 12).map((person) => (
                <div
                  key={`${person.id}-${person.job}`}
                  className="rounded-lg border border-white/10 bg-[#0b101c] px-5 py-4"
                >
                  <p className="text-sm font-semibold">{person.name}</p>
                  <p className="mt-1 text-xs text-blue-400">{person.job}</p>
                </div>
              ))}
            </div>
          </div>
        )}

      </section>

      {/* SEASONS AND EPISODES */}

      <section id="seasons" className="scroll-mt-10 bg-[#080c15] py-24">

        <div className="mx-auto max-w-7xl px-6 md:px-12">

          <SectionHeading eyebrow="EXPLORE EVERY CHAPTER" title="Seasons & Episodes" />

          <div className="mt-12 space-y-6">

            {show.seasons?.map((season) => (
              <details
                key={season.id}
                className="group overflow-hidden rounded-2xl border border-white/10 bg-[#0c1220] transition hover:border-blue-400/30"
              >

                <summary className="flex cursor-pointer list-none flex-col gap-6 p-5 md:flex-row md:items-center md:p-7">

                  {season.poster_path ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w300${season.poster_path}`}
                      alt={season.name}
                      className="h-36 w-24 rounded-lg object-cover shadow-lg"
                    />
                  ) : (
                    <div className="flex h-36 w-24 items-center justify-center rounded-lg bg-[#14223c] text-3xl font-bold text-blue-400">
                      {season.season_number}
                    </div>
                  )}

                  <div className="flex-1">

                    <p className="text-xs font-bold tracking-[0.25em] text-blue-400">
                      SEASON {season.season_number}
                    </p>

                    <h3 className="mt-3 text-2xl font-bold">
                      {season.name}
                    </h3>

                    <p className="mt-3 text-sm text-slate-400">
                      {season.episode_count} Episodes
                    </p>

                    {season.overview && (
                      <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-500">
                        {season.overview}
                      </p>
                    )}

                  </div>

                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-blue-400/20 text-xl text-blue-400 transition group-open:rotate-180">
                    ↓
                  </span>

                </summary>

                <div className="border-t border-white/10 p-5 md:p-7">

                  {season.episodes?.length ? (
                    <div className="grid gap-5 md:grid-cols-2">

                      {season.episodes.map((episode) => (
                        <div
                          key={episode.id}
                          className="overflow-hidden rounded-xl border border-white/5 bg-[#070b13]"
                        >

                          {episode.still_path && (
                            <img
                              src={`https://image.tmdb.org/t/p/w500${episode.still_path}`}
                              alt={episode.name}
                              className="h-48 w-full object-cover"
                            />
                          )}

                          <div className="p-5">

                            <p className="text-xs font-bold tracking-widest text-blue-400">
                              EPISODE {episode.episode_number}
                            </p>

                            <h4 className="mt-2 text-lg font-bold">
                              {episode.name}
                            </h4>

                            <p className="mt-2 text-xs text-slate-500">
                              {episode.air_date || "Air date unavailable"}
                            </p>

                            <p className="mt-4 text-sm leading-7 text-slate-400">
                              {episode.overview || "No episode description available."}
                            </p>

                            <p className="mt-4 text-sm font-bold text-yellow-400">
                              ★ {Number(episode.vote_average || 0).toFixed(1)} / 10
                            </p>

                          </div>
                        </div>
                      ))}

                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">
                      Episode information is unavailable.
                    </p>
                  )}

                </div>

              </details>
            ))}

          </div>
        </div>
      </section>

      {/* PERSONAL TRACKER */}

      <section className="mx-auto max-w-7xl px-6 pb-20 md:px-12">
        <ContentTracker
          contentType={
            isAnime ? "anime" : isKDrama ? "kdrama" : "tv"
          }
          contentId={show.id}
        />
      </section>

      {/* PRODUCTION */}

      <section className="mx-auto max-w-7xl px-6 py-24 md:px-12">

        <SectionHeading eyebrow="BEHIND THE SCENES" title="Production Details" />

        <div className="mt-10 grid gap-5 sm:grid-cols-2">

          <DetailCard title="Networks">
            {show.networks?.map((item) => (
              <p key={item.id}>{item.name}</p>
            ))}
          </DetailCard>

          <DetailCard title="Production Companies">
            {show.production_companies?.map((item) => (
              <p key={item.id}>{item.name}</p>
            ))}
          </DetailCard>

          <DetailCard title="Production Countries">
            {show.production_countries?.map((item) => (
              <p key={item.name}>{item.name}</p>
            ))}
          </DetailCard>

          <DetailCard title="Languages">
            {show.spoken_languages?.map((item) => (
              <p key={item.english_name}>{item.english_name}</p>
            ))}
          </DetailCard>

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

        <Link
          href="/"
          className="mt-7 inline-block text-sm text-blue-400 transition hover:text-white"
        >
          Return to Homepage ↑
        </Link>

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
  return (
    <div className="rounded-xl border border-white/10 bg-[#0c1220] p-7">
      <h3 className="mb-5 text-lg font-bold text-blue-400">
        {title}
      </h3>
      <div className="space-y-3 text-sm text-slate-300">
        {children || <p className="text-slate-500">Information unavailable.</p>}
      </div>
    </div>
  );
}

function ErrorScreen({ message }: { message: string }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-[#05070d] text-white">
      <h1 className="text-3xl font-black text-blue-400">ANISHVERSE</h1>
      <p className="text-red-400">{message}</p>
      <Link
        href="/"
        className="rounded-xl bg-blue-500 px-6 py-3 hover:bg-blue-600"
      >
        Back to ANISHVERSE
      </Link>
    </main>
  );
}
