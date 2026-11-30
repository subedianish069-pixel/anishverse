
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  id: string;
  username: string | null;
};

export default function PeoplePage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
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

      const { data, error } = await supabase
        .from("profiles")
        .select("id, username")
        .order("username");

      if (error) {
        setError(error.message);
      } else {
        setProfiles(data || []);
      }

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
      <div className="mx-auto max-w-5xl">

        <h1 className="text-3xl font-bold tracking-wide">
          People
        </h1>

        <p className="mt-2 text-gray-400">
          Discover ANISHVERSE users and visit their profiles.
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
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProfiles.map((profile) => {
              const username = profile.username || "New User";

              return (
                <Link
                  key={profile.id}
                  href={`/profile/${profile.id}`}
                  className="rounded-xl border border-white/10 bg-[#111c30] p-5 transition hover:border-blue-500/60 hover:bg-[#16243b]"
                >
                  <div className="flex items-center gap-4">

                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600/20 text-lg font-bold text-blue-400">
                      {username[0].toUpperCase()}
                    </div>

                    <div>
                      <h2 className="font-semibold text-white">
                        @{username === "New User" ? username : username}
                      </h2>

                      <p className="mt-1 text-sm text-gray-400">
                        View Profile →
                      </p>
                    </div>

                  </div>
                </Link>
              );
            })}
          </div>
        )}

      </div>
    </main>
  );
}
