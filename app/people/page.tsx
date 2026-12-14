"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type ContentType = "movie" | "tv" | "anime" | "kdrama";

type Profile = {
  id: string;
  username: string | null;
};

type CategoryCounts = {
  movies: number;
  tv: number;
  anime: number;
  kdrama: number;
};

// ---------- Memory (fast loading) ----------
// Keeps the finished people list while you move between pages,
// then refreshes it quietly in the background.
let peopleMemory: {
  userId: string;
  profiles: Profile[];
  counts: Record<string, CategoryCounts>;
} | null = null;

export default function PeoplePage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [counts, setCounts] = useState<Record<string, CategoryCounts>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadPeople() {
      const supabase = createClient();

      const { data: authData } = await supabase.auth.getUser();

      if (!active) return;

      if (!authData.user) {
        setSignedOut(true);
        setError("Please log in to view people.");
        setLoading(false);
        return;
      }

      const currentUserId = authData.user.id;

      // Show the remembered list straight away, then refresh quietly.
      if (peopleMemory && peopleMemory.userId === currentUserId) {
        setProfiles(peopleMemory.profiles);
        setCounts(peopleMemory.counts);
        setLoading(false);
      } else {
        setLoading(true);
      }

      setError("");

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("id, username")
        .order("username");

      if (!active) return;

      if (profileError) {
        setError(profileError.message);
        setLoading(false);
        return;
      }

      const people = data || [];

      if (people.length === 0) {
        setProfiles([]);
        setCounts({});
        peopleMemory = { userId: currentUserId, profiles: [], counts: {} };
        setLoading(false);
        return;
      }

      const profileIds = people.map((profile) => profile.id);

      const [
        { data: historyData, error: historyError },
        { data: progressData, error: progressError },
      ] = await Promise.all([
        supabase
          .from("watch_history")
          .select("user_id, movie_id, content_type")
          .in("user_id", profileIds),

        supabase
          .from("show_progress")
          .select("user_id, show_id, content_type, status")
          .in("user_id", profileIds),
      ]);

      if (!active) return;

      if (historyError || progressError) {
        setError(
          historyError?.message ||
            progressError?.message ||
            "Unable to load user statistics."
        );
        setLoading(false);
        return;
      }

      const validTypes: ContentType[] = ["movie", "tv", "anime", "kdrama"];

      const userCounts: Record<string, CategoryCounts> = {};

      people.forEach((profile) => {
        userCounts[profile.id] = {
          movies: 0,
          tv: 0,
          anime: 0,
          kdrama: 0,
        };
      });

      (historyData || []).forEach((item) => {
        const type = item.content_type as ContentType;

        if (
          type === "movie" &&
          validTypes.includes(type) &&
          userCounts[item.user_id]
        ) {
          userCounts[item.user_id].movies += 1;
        }
      });

      (progressData || []).forEach((item) => {
        const type = item.content_type as ContentType;

        if (
          !validTypes.includes(type) ||
          !userCounts[item.user_id] ||
          item.status !== "completed"
        ) {
          return;
        }

        if (type === "tv") {
          userCounts[item.user_id].tv += 1;
        } else if (type === "anime") {
          userCounts[item.user_id].anime += 1;
        } else if (type === "kdrama") {
          userCounts[item.user_id].kdrama += 1;
        }
      });

      peopleMemory = {
        userId: currentUserId,
        profiles: people,
        counts: userCounts,
      };

      setProfiles(people);
      setCounts(userCounts);
      setLoading(false);
    }

    loadPeople();

    return () => {
      active = false;
    };
  }, []);

  const filteredProfiles = profiles.filter((profile) =>
    (profile.username || "New User")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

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
            The Anishverse community
          </p>
          <h1 className="mt-3 font-display text-5xl leading-none md:text-6xl">
            People
          </h1>
          <p className="mt-4 font-mono text-xs uppercase tracking-label text-tan">
            {profiles.length}{" "}
            {profiles.length === 1 ? "registered user" : "registered users"}
          </p>

          <div className="relative mt-10 max-w-xl">
            <span
              aria-hidden="true"
              className="absolute left-0 top-1/2 -translate-y-1/2 text-lg text-tan"
            >
              ⌕
            </span>
            <input
              type="text"
              aria-label="Search by username"
              placeholder="Search by username..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border-0 border-b border-rule bg-transparent py-3 pl-8 pr-2 text-sm text-ivory outline-none transition-colors duration-200 placeholder:text-tan/60 focus:border-copper"
            />
          </div>
        </header>

        {/* CONTENT */}

        <section className="mt-12">
          {loading ? (
            <>
              <p role="status" className="sr-only">
                Loading people
              </p>
              <div className="grid gap-6 md:grid-cols-2" aria-hidden="true">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="sp-skeleton h-44 rounded-sm bg-leather"
                  />
                ))}
              </div>
            </>
          ) : error ? (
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
          ) : filteredProfiles.length === 0 ? (
            <p className="py-16 text-center text-sm text-tan">
              No users found.
            </p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {filteredProfiles.map((profile) => {
                const username = profile.username || "New User";

                const userCount = counts[profile.id] || {
                  movies: 0,
                  tv: 0,
                  anime: 0,
                  kdrama: 0,
                };

                const categories = [
                  { label: "Movies", count: userCount.movies, tone: "bg-copper" },
                  { label: "TV Shows", count: userCount.tv, tone: "bg-oxblood" },
                  { label: "Anime", count: userCount.anime, tone: "bg-[#7C8A63]" },
                  { label: "K-Dramas", count: userCount.kdrama, tone: "bg-tan" },
                ];

                const total = categories.reduce(
                  (sum, category) => sum + category.count,
                  0
                );

                return (
                  <article
                    key={profile.id}
                    className="reveal tilt group overflow-hidden rounded-sm border border-rule bg-leather shadow-poster hover:shadow-lift"
                  >
                    <div className="p-5 md:p-6">
                      <Link
                        href={`/profile/${profile.id}`}
                        className="flex items-center gap-5"
                      >
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-sm border border-rule bg-umber font-display text-4xl text-copper">
                          {username.charAt(0).toUpperCase()}
                        </div>

                        <div className="min-w-0">
                          <h2 className="truncate font-display text-2xl leading-tight text-ivory transition-colors duration-200 group-hover:text-copper">
                            @{username}
                          </h2>
                          <p className="mt-1 font-mono text-[11px] uppercase tracking-label text-copper">
                            View profile →
                          </p>
                        </div>
                      </Link>

                      <div className="mt-6 grid grid-cols-4 border-t border-rule pt-5">
                        {categories.map((category, index) => (
                          <div
                            key={category.label}
                            className={`${
                              index > 0 ? "border-l border-rule pl-3" : ""
                            } min-w-0`}
                          >
                            <p className="font-display text-3xl leading-none text-ivory">
                              {category.count}
                            </p>
                            <p className="mt-2 truncate font-mono text-[9px] uppercase tracking-label text-tan">
                              {category.label}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Mini film strip: this person's taste at a glance */}
                    {total > 0 ? (
                      <div
                        role="img"
                        aria-label={`${username}: ${categories
                          .map((c) => `${c.label} ${c.count}`)
                          .join(", ")}`}
                        className="flex h-1.5 w-full gap-px"
                      >
                        {categories
                          .filter((category) => category.count > 0)
                          .map((category) => (
                            <div
                              key={category.label}
                              style={{ flexGrow: category.count, flexBasis: 0 }}
                              className={category.tone}
                            />
                          ))}
                      </div>
                    ) : (
                      <div className="h-1.5 w-full bg-umber" />
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}