
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type ContentType = "movie" | "tv" | "anime" | "kdrama";
type TabType = "watchlist" | "library";
type FilterType = "all" | ContentType;

type Profile = {
  id: string;
  username: string | null;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
};

type ContentItem = {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
  rating: number;
  contentType: ContentType;
  status: string;
};

function UserProfileContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const userId = params.id;

  const [profile, setProfile] = useState<Profile | null>(null);
  const [currentUserId, setCurrentUserId] = useState("");
  const [watchlist, setWatchlist] = useState<ContentItem[]>([]);
  const [library, setLibrary] = useState<ContentItem[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>("watchlist");
  const [filter, setFilter] = useState<FilterType>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [usernameInput, setUsernameInput] = useState("");
  const [savingUsername, setSavingUsername] = useState(false);
  const [usernameError, setUsernameError] = useState("");
  const [usernameSuccess, setUsernameSuccess] = useState("");

  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError("");

    const supabase = createClient();

    const { error } = await supabase.auth.signOut();

    if (error) {
      setLogoutError(error.message);
      setLoggingOut(false);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  async function saveUsername() {
    const username = usernameInput.trim().toLowerCase();

    setUsernameError("");
    setUsernameSuccess("");

    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      setUsernameError(
        "Use 3–20 characters: lowercase letters, numbers or underscores."
      );
      return;
    }

    if (!profile || profile.id !== currentUserId) return;

    setSavingUsername(true);

    const supabase = createClient();

    const { error } = await supabase
      .from("profiles")
      .update({ username })
      .eq("id", currentUserId);

    if (error) {
      if (error.code === "23505") {
        setUsernameError("This username is already taken.");
      } else {
        setUsernameError(error.message);
      }

      setSavingUsername(false);
      return;
    }

    setProfile((previous) =>
      previous ? { ...previous, username } : previous
    );

    setUsernameInput("");
    setUsernameSuccess("Username saved successfully!");
    setSavingUsername(false);
  }

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function loadProfile() {
      setLoading(true);
      setError("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (cancelled) return;

      if (authError || !authData.user) {
        setError("Please sign in to view user profiles.");
        setLoading(false);
        return;
      }

      setCurrentUserId(authData.user.id);

      const { data: profileData, error: profileError } =
        await supabase
          .from("profiles")
          .select("id, username, full_name, avatar_url, bio")
          .eq("id", userId)
          .maybeSingle();

      if (cancelled) return;

      if (profileError || !profileData) {
        setError("Unable to find this user profile.");
        setLoading(false);
        return;
      }

      setProfile(profileData);

      const [
        { data: watchlistData, error: watchlistError },
        { data: historyData, error: historyError },
        { data: progressData, error: progressError },
      ] = await Promise.all([
        supabase
          .from("watchlist")
          .select("movie_id, content_type")
          .eq("user_id", userId),

        supabase
          .from("watch_history")
          .select("movie_id, content_type")
          .eq("user_id", userId),

        supabase
          .from("show_progress")
          .select("show_id, content_type, status")
          .eq("user_id", userId),
      ]);

      if (cancelled) return;

      if (watchlistError || historyError || progressError) {
        setError(
          watchlistError?.message ||
          historyError?.message ||
          progressError?.message ||
          "Unable to load profile records."
        );
        setLoading(false);
        return;
      }

      async function getDetails(
        id: number,
        contentType: ContentType,
        status: string
      ): Promise<ContentItem | null> {
        try {
          const endpoint =
            contentType === "movie"
              ? `/api/movie/${id}`
              : `/api/tv/${id}`;

          const response = await fetch(endpoint);

          if (!response.ok) return null;

          const data = await response.json();

          return {
            id,
            title: data.title || data.name || "Unknown Title",
            poster_path: data.poster_path || null,
            release_date:
              data.release_date || data.first_air_date || "",
            rating: data.vote_average || 0,
            contentType,
            status,
          };
        } catch {
          return null;
        }
      }

      const validTypes: ContentType[] = [
        "movie",
        "tv",
        "anime",
        "kdrama",
      ];

      const watchlistResults = await Promise.all(
        (watchlistData || []).map((item) => {
          const type = item.content_type as ContentType;

          if (!validTypes.includes(type)) return null;

          return getDetails(item.movie_id, type, "watchlist");
        })
      );

      const libraryRequests = [
        ...(historyData || []).map((item) => ({
          id: item.movie_id,
          contentType: item.content_type as ContentType,
          status: "completed",
        })),

        ...(progressData || []).map((item) => ({
          id: item.show_id,
          contentType: item.content_type as ContentType,
          status: item.status,
        })),
      ];

      const libraryResults = await Promise.all(
        libraryRequests.map((item) => {
          if (!validTypes.includes(item.contentType)) return null;

          return getDetails(item.id, item.contentType, item.status);
        })
      );

      if (cancelled) return;

      setWatchlist(
        watchlistResults
          .filter((item): item is ContentItem => item !== null)
          .sort((a, b) => a.title.localeCompare(b.title))
      );

      setLibrary(
        libraryResults
          .filter((item): item is ContentItem => item !== null)
          .sort((a, b) => a.title.localeCompare(b.title))
      );

      setLoading(false);
    }

    if (userId) loadProfile();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const currentItems =
    activeTab === "watchlist" ? watchlist : library;

  const filteredItems =
    filter === "all"
      ? currentItems
      : currentItems.filter(
          (item) => item.contentType === filter
        );

  const filters: { label: string; value: FilterType }[] = [
    { label: "ALL", value: "all" },
    { label: "MOVIES", value: "movie" },
    { label: "TV SHOWS", value: "tv" },
    { label: "ANIME", value: "anime" },
    { label: "K-DRAMAS", value: "kdrama" },
  ];

  return (
    <main className="min-h-screen bg-[#050914] text-white">
      <header className="border-b border-white/10 bg-[#080e1b] px-6 py-8 md:px-12">
        <Link
          href="/"
          className="text-sm font-semibold text-blue-400 hover:text-blue-300"
        >
          ← BACK TO ANISHVERSE
        </Link>

        {loading ? (
          <p className="mx-auto mt-16 max-w-7xl text-slate-400">
            Loading profile...
          </p>
        ) : error ? (
          <p className="mx-auto mt-16 max-w-7xl text-red-400">
            {error}
          </p>
        ) : profile ? (
          <div className="mx-auto mt-12 flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-blue-500/40 bg-[#111827] text-4xl font-black text-blue-400">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                (profile.username || "U")
                  .charAt(0)
                  .toUpperCase()
              )}
            </div>

            <div>
              <p className="text-xs font-bold tracking-[0.35em] text-blue-400">
                ANISHVERSE MEMBER
              </p>

              <h1 className="mt-3 text-4xl font-black md:text-5xl">
                {profile.username || "USER"}
              </h1>

              {profile.username && (
                <p className="mt-2 text-sm text-blue-400">
                  @{profile.username}
                </p>
              )}

              {profile.id === currentUserId && (
                <div className="mt-5">
                  <button
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="rounded-lg border border-red-500/40 bg-red-500/10 px-5 py-3 text-xs font-bold tracking-wider text-red-400 transition hover:bg-red-500 hover:text-white disabled:opacity-50"
                  >
                    {loggingOut ? "LOGGING OUT..." : "LOG OUT"}
                  </button>

                  {logoutError && (
                    <p className="mt-2 text-sm text-red-400">
                      {logoutError}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </header>

      {!loading && !error && profile && (
        <section className="mx-auto max-w-7xl px-6 py-10 md:px-12">

          {profile.id === currentUserId && !profile.username && (
            <div className="mb-10 max-w-xl rounded-2xl border border-blue-500/30 bg-[#0b1425] p-6">
              <h2 className="text-xl font-bold">
                Set Your Username
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                Choose a unique username for your ANISHVERSE profile.
              </p>

              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="Enter username"
                  maxLength={20}
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#050914] px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
                />

                <button
                  onClick={saveUsername}
                  disabled={savingUsername}
                  className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-500 disabled:opacity-50"
                >
                  {savingUsername ? "SAVING..." : "SAVE USERNAME"}
                </button>
              </div>

              {usernameError && (
                <p className="mt-3 text-sm text-red-400">
                  {usernameError}
                </p>
              )}

              {usernameSuccess && (
                <p className="mt-3 text-sm text-green-400">
                  {usernameSuccess}
                </p>
              )}
            </div>
          )}

          <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-[#0b101c] p-5">
              <p className="text-xs font-bold text-slate-500">WATCHLIST</p>
              <p className="mt-2 text-3xl font-black">{watchlist.length}</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0b101c] p-5">
              <p className="text-xs font-bold text-slate-500">LIBRARY</p>
              <p className="mt-2 text-3xl font-black">{library.length}</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0b101c] p-5">
              <p className="text-xs font-bold text-slate-500">COMPLETED</p>
              <p className="mt-2 text-3xl font-black">
                {library.filter((item) => item.status === "completed").length}
              </p>
            </div>
          </div>

          <div className="mb-8 flex flex-wrap gap-3">
            <button
              onClick={() => {
                setActiveTab("watchlist");
                setFilter("all");
              }}
              className={`rounded-lg px-6 py-3 text-xs font-bold tracking-wider transition ${
                activeTab === "watchlist"
                  ? "bg-blue-500 text-white"
                  : "border border-white/10 bg-[#0b101c] text-slate-400 hover:text-white"
              }`}
            >
              WATCHLIST
            </button>

            <button
              onClick={() => {
                setActiveTab("library");
                setFilter("all");
              }}
              className={`rounded-lg px-6 py-3 text-xs font-bold tracking-wider transition ${
                activeTab === "library"
                  ? "bg-blue-500 text-white"
                  : "border border-white/10 bg-[#0b101c] text-slate-400 hover:text-white"
              }`}
            >
              MY LIBRARY
            </button>
          </div>

          <div className="mb-8 flex flex-wrap gap-3">
            {filters.map((item) => (
              <button
                key={item.value}
                onClick={() => setFilter(item.value)}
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

          {filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0b101c] px-6 py-20 text-center">
              <h2 className="text-2xl font-bold">Nothing here yet</h2>
              <p className="mt-3 text-sm text-slate-400">
                This section doesn't have any titles yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {filteredItems.map((item) => (
                <Link
                  key={`${item.contentType}-${item.id}-${item.status}`}
                  href={
                    item.contentType === "movie"
                      ? `/movies/${item.id}`
                      : `/tv/${item.id}`
                  }
                  className="group overflow-hidden rounded-xl border border-white/10 bg-[#0b101c] transition duration-300 hover:-translate-y-1 hover:border-blue-500/50"
                >
                  <div className="relative aspect-[2/3] overflow-hidden bg-[#111827]">
                    {item.poster_path ? (
                      <img
                        src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                        alt={item.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-slate-500">
                        NO POSTER
                      </div>
                    )}

                    <div className="absolute left-2 top-2 rounded bg-black/80 px-2 py-1 text-[10px] font-bold uppercase text-blue-300">
                      {item.contentType}
                    </div>
                  </div>

                  <div className="p-3">
                    <h3 className="line-clamp-1 text-sm font-bold">
                      {item.title}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      {item.release_date
                        ? item.release_date.slice(0, 4)
                        : "Release date unknown"}
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase text-blue-400">
                        {activeTab === "watchlist"
                          ? "IN WATCHLIST"
                          : item.status.replace("_", " ")}
                      </span>

                      <span className="text-xs text-yellow-400">
                        ★ {item.rating.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

export default function UserProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#050914] px-6 py-20 text-slate-400">
          Loading profile...
        </main>
      }
    >
      <UserProfileContent />
    </Suspense>
  );
}
