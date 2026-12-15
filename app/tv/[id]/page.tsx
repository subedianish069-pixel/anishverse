import { Children, Suspense } from "react";
import Link from "next/link";
import ContentTracker from "@/components/ContentTracker";
import BackLink from "@/components/BackLink";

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
    <main className="min-h-screen bg-transparent text-ivory">
      <p role="status" className="sr-only">
        Loading series
      </p>
      <div
        aria-hidden="true"
        className="mx-auto max-w-[1400px] px-5 py-14 md:px-10"
      >
        <div className="sp-skeleton h-3 w-28 rounded-sm bg-leather" />
        <div className="sp-skeleton mt-20 h-3 w-40 rounded-sm bg-leather" />
        <div className="sp-skeleton mt-6 h-16 w-3/4 max-w-xl rounded-sm bg-leather" />
        <div className="sp-skeleton mt-6 h-3 w-64 rounded-sm bg-leather" />
        <div className="sp-skeleton mt-10 h-24 w-full max-w-2xl rounded-sm bg-leather" />
      </div>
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

  const category = isAnime ? "Anime" : isKDrama ? "K-Drama" : "TV series";

  const directors =
    show.credits?.crew?.filter(
      (person) =>
        person.job === "Director" || person.job === "Executive Producer"
    ) || [];

  const cast = show.credits?.cast?.slice(0, 12) || [];

  const year = show.first_air_date?.substring(0, 4) || "Unknown";
  const rating = Number(show.vote_average || 0).toFixed(1);
  const genreLine = (show.genres || []).map((g) => g.name).join(" / ");

  return (
    <main className="min-h-screen overflow-hidden bg-transparent text-ivory">
      {/* HERO */}

      <section className="relative min-h-[640px] border-b border-rule">
        {show.backdrop_path && (
          <img
            src={`https://image.tmdb.org/t/p/w1280${show.backdrop_path}`}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
        )}
        <div className="absolute inset-0 bg-oxblood/15" />
        <div className="absolute inset-0 bg-gradient-to-r from-charcoal via-charcoal/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-transparent to-transparent" />

        <div className="relative z-10 mx-auto flex min-h-[640px] max-w-[1400px] flex-col justify-between px-5 pb-16 pt-8 md:px-10">
          <BackLink className="w-fit font-mono text-[11px] uppercase tracking-label text-tan transition-colors duration-200 hover:text-copper" />

          <div className="mt-16 max-w-3xl">
            <p className="font-mono text-[11px] uppercase tracking-label text-copper">
              Now showing · {category}
            </p>

            <h1 className="mt-5 font-display text-5xl leading-[1.02] md:text-7xl">
              {show.name}
            </h1>

            {show.tagline && (
              <p className="mt-4 font-display text-xl italic text-copper md:text-2xl">
                {show.tagline}
              </p>
            )}

            <p className="mt-6 font-mono text-xs uppercase tracking-label text-tan">
              {year} · {rating} / 10 · {show.number_of_seasons}{" "}
              {show.number_of_seasons === 1 ? "season" : "seasons"} ·{" "}
              {show.number_of_episodes}{" "}
              {show.number_of_episodes === 1 ? "episode" : "episodes"}
            </p>

            {genreLine && (
              <p className="mt-3 font-mono text-xs uppercase tracking-label text-ivory/80">
                {genreLine}
              </p>
            )}

            <p className="mt-7 max-w-2xl text-sm leading-7 text-ivory/80 md:text-base md:leading-8">
              {show.overview || "No description available."}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#seasons"
                className="rounded-sm bg-copper px-7 py-3.5 text-xs font-semibold uppercase tracking-label text-charcoal transition-colors duration-200 ease-soft hover:bg-copper-hover active:bg-copper-active"
              >
                Explore episodes
              </a>

              <a
                href="#cast"
                className="rounded-sm border border-rule px-7 py-3.5 text-xs font-semibold uppercase tracking-label text-ivory transition-colors duration-200 ease-soft hover:border-copper hover:text-copper"
              >
                Explore cast
              </a>
            </div>
          </div>
        </div>

        {show.poster_path && (
          <div className="tilt absolute bottom-12 right-12 hidden w-48 overflow-hidden rounded-sm border border-rule shadow-lift xl:block">
            <img
              src={`https://image.tmdb.org/t/p/w500${show.poster_path}`}
              alt={show.name}
              className="w-full"
            />
          </div>
        )}
      </section>

      {/* QUICK FACTS */}

      <section className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="grid grid-cols-2 border-b border-rule md:grid-cols-4">
          <Fact label="Total seasons" value={show.number_of_seasons} first />
          <Fact label="Total episodes" value={show.number_of_episodes} />
          <Fact label="Current status" value={show.status || "Unknown"} />
          <Fact
            label="Episode length"
            value={
              show.episode_run_time?.length
                ? `${show.episode_run_time[0]} min`
                : "Unknown"
            }
          />
        </div>
      </section>

      {/* CAST */}

      <section
        id="cast"
        className="mx-auto max-w-[1400px] scroll-mt-20 px-5 py-20 md:px-10"
      >
        <SectionHeading
          eyebrow="The people behind the story"
          title="Cast & crew"
        />

        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 md:grid-cols-4 md:gap-x-6 lg:grid-cols-6">
          {cast.map((person) => (
            <div key={person.id} className="reveal group min-w-0">
              <div className="tilt relative aspect-[2/3] overflow-hidden rounded-sm border border-rule bg-leather shadow-poster hover:shadow-lift">
                {person.profile_path ? (
                  <img
                    src={`https://image.tmdb.org/t/p/w300${person.profile_path}`}
                    alt={person.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-umber font-display text-5xl text-tan">
                    {person.name.charAt(0)}
                  </div>
                )}
              </div>

              <div className="pt-3">
                <h3 className="truncate font-display text-lg leading-tight text-ivory">
                  {person.name}
                </h3>
                <p className="mt-1 truncate font-display text-sm italic text-copper">
                  {person.character ? `as ${person.character}` : "Cast"}
                </p>
              </div>
            </div>
          ))}
        </div>

        {directors.length > 0 && (
          <div className="mt-16">
            <h3 className="font-display text-3xl">Directors &amp; producers</h3>

            <div className="mt-6 grid gap-x-8 gap-y-4 border-t border-rule pt-6 sm:grid-cols-2 lg:grid-cols-3">
              {directors.slice(0, 12).map((person) => (
                <div key={`${person.id}-${person.job}`}>
                  <p className="text-sm font-semibold text-ivory">
                    {person.name}
                  </p>
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-label text-copper">
                    {person.job}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* SEASONS AND EPISODES */}

      <section
        id="seasons"
        className="scroll-mt-20 border-t border-rule bg-umber/80 py-20"
      >
        <div className="mx-auto max-w-[1400px] px-5 md:px-10">
          <SectionHeading
            eyebrow="Explore every chapter"
            title="Seasons & episodes"
          />

          <div className="mt-12 border-t border-rule">
            {show.seasons?.map((season) => (
              <details key={season.id} className="group border-b border-rule">
                <summary className="flex cursor-pointer list-none flex-col gap-5 py-6 md:flex-row md:items-center md:gap-8 [&::-webkit-details-marker]:hidden">
                  {season.poster_path ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w300${season.poster_path}`}
                      alt={season.name}
                      loading="lazy"
                      className="h-36 w-24 shrink-0 rounded-sm border border-rule object-cover shadow-poster"
                    />
                  ) : (
                    <div className="flex h-36 w-24 shrink-0 items-center justify-center rounded-sm border border-rule bg-leather font-display text-4xl text-copper">
                      {season.season_number}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[11px] uppercase tracking-label text-copper">
                      Season {season.season_number}
                    </p>

                    <h3 className="mt-2 font-display text-3xl leading-tight">
                      {season.name}
                    </h3>

                    <p className="mt-2 font-mono text-xs uppercase tracking-label text-tan">
                      {season.episode_count}{" "}
                      {season.episode_count === 1 ? "episode" : "episodes"}
                    </p>

                    {season.overview && (
                      <p className="mt-3 max-w-3xl text-sm leading-7 text-tan">
                        {season.overview}
                      </p>
                    )}
                  </div>

                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-rule text-lg text-copper transition-transform duration-200 group-open:rotate-180">
                    ↓
                  </span>
                </summary>

                <div className="pb-10 pt-2">
                  {season.episodes?.length ? (
                    <div className="grid gap-x-6 gap-y-8 md:grid-cols-2">
                      {season.episodes.map((episode) => (
                        <div
                          key={episode.id}
                          className="overflow-hidden rounded-sm border border-rule bg-charcoal"
                        >
                          {episode.still_path && (
                            <img
                              src={`https://image.tmdb.org/t/p/w500${episode.still_path}`}
                              alt={episode.name}
                              loading="lazy"
                              className="h-48 w-full object-cover"
                            />
                          )}

                          <div className="p-5">
                            <p className="font-mono text-[11px] uppercase tracking-label text-copper">
                              Episode {episode.episode_number} ·{" "}
                              {episode.air_date || "Air date unavailable"}
                            </p>

                            <h4 className="mt-2 font-display text-2xl leading-tight">
                              {episode.name}
                            </h4>

                            <p className="mt-3 text-sm leading-7 text-tan">
                              {episode.overview ||
                                "No episode description available."}
                            </p>

                            <p className="mt-4 font-mono text-xs uppercase tracking-label text-ivory">
                              {Number(episode.vote_average || 0).toFixed(1)} /
                              10
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-tan">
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

      <section className="mx-auto max-w-[1400px] px-5 py-20 md:px-10">
        <div className="max-w-xl">
          <ContentTracker
            contentType={isAnime ? "anime" : isKDrama ? "kdrama" : "tv"}
            contentId={show.id}
          />
        </div>
      </section>

      {/* PRODUCTION */}

      <section className="border-t border-rule py-20">
        <div className="mx-auto max-w-[1400px] px-5 md:px-10">
          <SectionHeading
            eyebrow="Behind the scenes"
            title="Production details"
          />

          <div className="mt-10 grid gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            <DetailCard title="Networks" first>
              {show.networks?.map((item) => (
                <p key={item.id}>{item.name}</p>
              ))}
            </DetailCard>

            <DetailCard title="Production companies">
              {show.production_companies?.map((item) => (
                <p key={item.id}>{item.name}</p>
              ))}
            </DetailCard>

            <DetailCard title="Production countries">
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

        <Link
          href="/"
          className="mt-7 inline-block font-mono text-[11px] uppercase tracking-label text-copper transition-colors duration-200 hover:text-copper-hover"
        >
          Return to Discover ↑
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
  const hasContent = Children.toArray(children).length > 0;

  return (
    <div className={`${first ? "" : "lg:border-l lg:border-rule lg:pl-6"} pr-4`}>
      <h3 className="mb-4 font-display text-2xl text-ivory">{title}</h3>

      <div className="space-y-2 text-sm text-tan">
        {hasContent ? children : <p>Information unavailable.</p>}
      </div>
    </div>
  );
}

function ErrorScreen({ message }: { message: string }) {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-5 bg-transparent px-5 text-center text-ivory">
      <h1 className="font-display text-4xl">Anishverse</h1>
      <p role="alert" className="text-sm text-[#E07A85]">
        {message}
      </p>
      <Link
        href="/"
        className="rounded-sm bg-copper px-6 py-3 text-xs font-semibold uppercase tracking-label text-charcoal transition-colors duration-200 ease-soft hover:bg-copper-hover active:bg-copper-active"
      >
        Back to Discover
      </Link>
    </main>
  );
}