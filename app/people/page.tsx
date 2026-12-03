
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

export default function PeoplePage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [counts, setCounts] = useState<Record<string, CategoryCounts>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPeople() {
      const supabase = createClient();

      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        setError("Please log in to view people.");
        setLoading(false);
        return;
      }

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("id, username")
        .order("username");

      if (profileError) {
        setError(profileError.message);
        setLoading(false);
        return;
      }

      const people = data || [];
      setProfiles(people);

      if (people.length === 0) {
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

      if (historyError || progressError) {
        setError(
          historyError?.message ||
          progressError?.message ||
          "Unable to load user statistics."
        );
        setLoading(false);
        return;
      }

      const validTypes: ContentType[] = [
        "movie",
        "tv",
        "anime",
        "kdrama",
      ];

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

      setCounts(userCounts);
      setLoading(false);
    }

    loadPeople();
  }, []);

  const filteredProfiles = profiles.filter((profile) =>
    (profile.username || "New User")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-[#080e1b] px-6 py-12 text-white">
      <div className="mx-auto max-w-6xl">

        <h1 className="text-3xl font-bold tracking-wide">
          People
        </h1>

        <p className="mt-2 text-gray-400">
          Discover ANISHVERSE users and explore what they watch.
        </p>

        <p className="mt-4 text-sm text-blue-400">
          {profiles.length} Registered Users
        </p>

        <input
          type="text"
          placeholder="Search by username..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="mt-8 w-full rounded-xl border border-white/10 bg-[#111c30] px-5 py-4 text-white outline-none placeholder:text-gray-500 focus:border-blue-500"
        />

        {loading ? (
          <p className="mt-8 text-gray-400">
            Loading people...
          </p>
        ) : error ? (
          <p className="mt-8 text-red-400">
            {error}
          </p>
        ) : filteredProfiles.length === 0 ? (
          <p className="mt-8 text-gray-400">
            No users found.
          </p>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {filteredProfiles.map((profile) => {
              const username = profile.username || "New User";

              const userCount = counts[profile.id] || {
                movies: 0,
                tv: 0,
                anime: 0,
                kdrama: 0,
              };

              const categories = [
                { label: "MOVIES", count: userCount.movies },
                { label: "TV SHOWS", count: userCount.tv },
                { label: "ANIME", count: userCount.anime },
                { label: "K-DRAMAS", count: userCount.kdrama },
              ];

              return (
                <div
                  key={profile.id}
                  className="rounded-xl border border-white/10 bg-[#111c30] p-5 transition hover:border-blue-500/40"
                >
                  <Link
                    href={`/profile/${profile.id}`}
                    className="flex items-center gap-4"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-lg font-bold text-blue-400">
                      {username[0].toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <h2 className="truncate font-semibold text-white">
                        @{username}
                      </h2>

                      <p className="mt-1 text-sm text-gray-400">
                        View Profile →
                      </p>
                    </div>
                  </Link>

                  <div className="mt-5 grid grid-cols-4 gap-2">
                    {categories.map((category) => (
                      <div
                        key={category.label}
                        className="rounded-lg border border-white/5 bg-[#080e1b] px-2 py-3 text-center"
                      >
                        <p className="text-xl font-black text-white">
                          {category.count}
                        </p>

                        <p className="mt-1 text-[9px] font-bold leading-tight tracking-wide text-slate-400">
                          {category.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </main>
  );
}
