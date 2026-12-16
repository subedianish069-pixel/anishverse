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

type Detail = {
  title: string;
  poster_path: string | null;
  release_date: string;
  rating: number;
};

// ---------- Memory (fast loading) ----------
// profileMemory keeps each finished profile while you move between pages.
// detailMemory keeps poster, year and rating for each title.
// It shares the same browser-tab storage as Library and Watchlist.

const STORAGE_KEY = "anishverse-library-details-v1";

const detailMemory = new Map<string, Detail>();
const profileMemory = new Map<
  string,
  { profile: Profile; watchlist: ContentItem[]; library: ContentItem[] }
>();
let detailsLoadedFromStorage = false;

function loadDetailsFromStorage() {
  if (detailsLoadedFromStorage || typeof window === "undefined") return;
  detailsLoadedFromStorage = true;

  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;

    const entries = JSON.parse(raw) as [string, Detail][];
    for (const [key, value] of entries) {
      detailMemory.set(key, value);
    }
  } catch {
    // If storage is blocked or broken, we simply load from the server.
  }
}

function saveDetailsToStorage() {
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(Array.from(detailMemory.entries()))
    );
  } catch {
    // Ignore storage errors.
  }
}

async function fetchDetail(
  contentType: ContentType,
  id: number
): Promise<Detail | null> {
  const key = `${contentType === "movie" ? "movie" : "tv"}-${id}`;
  const cached = detailMemory.get(key);
  if (cached) return cached;

  try {
    const endpoint =
      contentType === "movie" ? `/api/movie/${id}` : `/api/tv/${id}`;

    const response = await fetch(endpoint);
    if (!response.ok) return null;

    const data = await response.json();

    const detail: Detail = {
      title: data.title || data.name || "Unknown Title",
      poster_path: data.poster_path || null,
      release_date: data.release_date || data.first_air_date || "",
      rating: data.vote_average || 0,
    };

    detailMemory.set(key, detail);
    return detail;
  } catch {
    return null;
  }
}

const validTypes: ContentType[] = ["movie", "tv", "anime", "kdrama"];

async function buildItems(
  requests: { id: number; contentType: ContentType; status: string }[]
): Promise<ContentItem[]> {
  const built: (ContentItem | null)[] = [];
  const groupSize = 12;

  const valid = requests.filter((item) =>
    validTypes.includes(item.contentType)
  );

  for (let i = 0; i < valid.length; i += groupSize) {
    const group = valid.slice(i, i + groupSize);

    const results = await Promise.all(
      group.map(async (item) => {
        const detail = await fetchDetail(item.contentType, item.id);
        if (!detail) return null;

        return {
          id: item.id,
          title: detail.title,
          poster_path: detail.poster_path,
          release_date: detail.release_date,
          rating: detail.rating,
          contentType: item.contentType,
          status: item.status,
        } as ContentItem;
      })
    );

    built.push(...results);
  }

  return built
    .filter((item): item is ContentItem => item !== null)
    .sort((a, b) => a.title.localeCompare(b.title));
}

const filters: { label: string; value: FilterType }[] = [
  { label: "All", value: "all" },
  { label: "Movies", value: "movie" },
  { label: "TV Shows", value: "tv" },
  { label: "Anime", value: "anime" },
  { label: "K-Dramas", value: "kdrama" },
];

function stampClass(status: string) {
  if (status === "watched" || status === "completed") {
    return "border-oxblood bg-oxblood/25 text-ivory";
  }
  if (status === "watching") {
    return "border-copper text-copper";
  }
  return "border-rule text-tan";
}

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

  const [editingUsername, setEditingUsername] = useState(false);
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

  function startEditingUsername() {
    setUsernameError("");
    setUsernameSuccess("");
    setUsernameInput(profile?.username ?? "");
    setEditingUsername(true);
  }

  function cancelEditingUsername() {
    setUsernameError("");
    setUsernameInput("");
    setEditingUsername(false);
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

    if (username === profile.username) {
      setUsernameError("That is already your username.");
      return;
    }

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

    // Keep the remembered profile in sync so the old name does not come back.
    const memoryKey = `${currentUserId}:${userId}`;
    const remembered = profileMemory.get(memoryKey);
    if (remembered) {
      profileMemory.set(memoryKey, {
        ...remembered,
        profile: { ...remembered.profile, username },
      });
    }

    setUsernameInput("");
    setEditingUsername(false);
    setUsernameSuccess("Username saved successfully!");
    setSavingUsername(false);
  }

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    async function loadProfile() {
      loadDetailsFromStorage();
      setError("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (cancelled) return;

      if (authError || !authData.user) {
        setError("Please sign in to view user profiles.");
        setLoading(false);
        return;
      }

      const viewerId = authData.user.id;
      const isOwner = viewerId === userId;

      setCurrentUserId(viewerId);

      // Show the remembered profile straight away, then refresh quietly.
      const memoryKey = `${viewerId}:${userId}`;
      const remembered = profileMemory.get(memoryKey);

      if (remembered) {
        setProfile(remembered.profile);
        setWatchlist(remembered.watchlist);
        setLibrary(remembered.library);
        setLoading(false);
      } else {
        setLoading(true);
      }

      const { data: profileData, error: profileError } = await supabase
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

      // Watchlist is private: only asked for on your own profile.
      const [watchlistResult, historyResult, progressResult] =
        await Promise.all([
          isOwner
            ? supabase
                .from("watchlist")
                .select("movie_id, content_type")
                .eq("user_id", userId)
            : Promise.resolve({
                data: [] as { movie_id: number; content_type: string }[],
                error: null,
              }),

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

      if (
        watchlistResult.error ||
        historyResult.error ||
        progressResult.error
      ) {
        setError(
          watchlistResult.error?.message ||
            historyResult.error?.message ||
            progressResult.error?.message ||
            "Unable to load profile records."
        );
        setLoading(false);
        return;
      }

      const watchlistRequests = (watchlistResult.data || []).map((item) => ({
        id: item.movie_id,
        contentType: item.content_type as ContentType,
        status: "watchlist",
      }));

      const libraryRequests = [
        ...(historyResult.data || []).map((item) => ({
          id: item.movie_id,
          contentType: item.content_type as ContentType,
          status: "completed",
        })),

        ...(progressResult.data || []).map((item) => ({
          id: item.show_id,
          contentType: item.content_type as ContentType,
          status: item.status as string,
        })),
      ];

      const [watchlistItems, libraryItems] = await Promise.all([
        buildItems(watchlistRequests),
        buildItems(libraryRequests),
      ]);

      if (cancelled) return;

      saveDetailsToStorage();

      profileMemory.set(memoryKey, {
        profile: profileData,
        watchlist: watchlistItems,
        library: libraryItems,
      });

      setWatchlist(watchlistItems);
      setLibrary(libraryItems);
      setLoading(false);
    }

    if (userId) loadProfile();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const isOwner = !!profile && profile.id === currentUserId;

  // Visitors only ever see the Library
  const tab: TabType = isOwner ? activeTab : "library";

  const currentItems = tab === "watchlist" ? watchlist : library;

  const counts: Record<FilterType, number> = {
    all: currentItems.length,
    movie: currentItems.filter((item) => item.contentType === "movie").length,
    tv: currentItems.filter((item) => item.contentType === "tv").length,
    anime: currentItems.filter((item) => item.contentType === "anime").length,
    kdrama: currentItems.filter((item) => item.contentType === "kdrama")
      .length,
  };

  const filteredItems =
    filter === "all"
      ? currentItems
      : currentItems.filter((item) => item.contentType === filter);

  const completedCount = library.filter(
    (item) => item.status === "completed"
  ).length;

  const gridClass =
    "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7";

  const tabButton = (active: boolean) =>
    `relative px-4 pb-3 pt-4 text-xs font-medium uppercase tracking-label transition-colors duration-200 ease-soft ${
      active ? "bg-umber text-ivory" : "text-tan hover:text-ivory"
    }`;

  const showUsernameBox =
    isOwner && !!profile && (!profile.username || editingUsername);

  return (
    <main className="min-h-screen bg-transparent text-ivory">
      <div className="mx-auto max-w-[1400px] px-5 py-10 md:px-10 md:py-14">
        {/* TOP */}

        <header>
          <Link
            href="/"
            className="font-mono text-[11px] uppercase tracking-label text-tan transition-colors duration-200 hover:text-copper"
          >
            ← Discover
          </Link>

          {loading ? (
            <div className="mt-10 flex items-end gap-6" aria-hidden="true">
              <div className="sp-skeleton h-36 w-28 rounded-sm bg-leather md:h-52 md:w-36" />
              <div className="flex-1">
                <div className="sp-skeleton h-3 w-32 rounded-sm bg-leather" />
                <div className="sp-skeleton mt-4 h-12 w-64 rounded-sm bg-leather" />
              </div>
            </div>
          ) : error ? (
            <p role="alert" className="mt-12 text-sm text-[#E07A85]">
              {error}
            </p>
          ) : profile ? (
            <div className="mt-10 flex flex-col gap-6 sm:flex-row sm:items-end md:gap-8">
              <div className="w-28 shrink-0 overflow-hidden rounded-sm border border-rule bg-umber shadow-poster md:w-36">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt="Profile"
                    className="aspect-square w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-square w-full items-center justify-center font-display text-6xl text-copper">
                    {(profile.username || "U").charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="min-w-0 pb-1">
                <p className="font-mono text-[11px] uppercase tracking-label text-tan">
                  Anishverse member
                </p>

                <h1 className="mt-3 break-words font-display text-5xl leading-none md:text-6xl">
                  {profile.username || "User"}
                </h1>

                {profile.username && (
                  <p className="mt-3 font-mono text-xs uppercase tracking-label text-copper">
                    @{profile.username}
                  </p>
                )}

                {isOwner && profile.username && !editingUsername && (
                  <button
                    onClick={startEditingUsername}
                    className="mt-3 block font-mono text-[11px] uppercase tracking-label text-tan underline underline-offset-4 transition-colors duration-200 hover:text-copper"
                  >
                    Change username
                  </button>
                )}

                {usernameSuccess && !editingUsername && (
                  <p role="status" className="mt-3 text-sm text-copper">
                    {usernameSuccess}
                  </p>
                )}

                {profile.bio && (
                  <p className="mt-4 max-w-xl text-sm leading-6 text-tan">
                    {profile.bio}
                  </p>
                )}

                {isOwner && (
                  <div className="mt-6">
                    <button
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="rounded-sm border border-oxblood px-5 py-2.5 text-[11px] font-semibold uppercase tracking-label text-ivory transition-colors duration-200 ease-soft hover:bg-oxblood disabled:opacity-50"
                    >
                      {loggingOut ? "Logging out..." : "Log out"}
                    </button>

                    {logoutError && (
                      <p className="mt-2 text-sm text-[#E07A85]">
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
          <>
            {/* SET OR CHANGE USERNAME (own profile only) */}

            {showUsernameBox && (
              <section className="mt-12 max-w-xl rounded-sm border border-rule bg-umber p-6">
                <h2 className="font-display text-3xl">
                  {profile.username ? "Change your username" : "Set your username"}
                </h2>

                <p className="mt-2 text-sm text-tan">
                  {profile.username
                    ? "Pick a new unique username. Your library and counts stay the same."
                    : "Choose a unique username for your Anishverse profile."}
                </p>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
                  <input
                    type="text"
                    aria-label="Username"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveUsername();
                      if (e.key === "Escape" && profile.username) {
                        cancelEditingUsername();
                      }
                    }}
                    placeholder="Enter username"
                    maxLength={20}
                    autoComplete="off"
                    className="min-w-0 flex-1 border-0 border-b border-rule bg-transparent py-3 text-sm text-ivory outline-none transition-colors duration-200 placeholder:text-tan/60 focus:border-copper"
                  />

                  <button
                    onClick={saveUsername}
                    disabled={savingUsername}
                    className="rounded-sm bg-copper px-6 py-3 text-xs font-semibold uppercase tracking-label text-charcoal transition-colors duration-200 ease-soft hover:bg-copper-hover active:bg-copper-active disabled:opacity-50"
                  >
                    {savingUsername ? "Saving..." : "Save username"}
                  </button>

                  {profile.username && (
                    <button
                      onClick={cancelEditingUsername}
                      disabled={savingUsername}
                      className="rounded-sm border border-rule px-6 py-3 text-xs font-semibold uppercase tracking-label text-tan transition-colors duration-200 ease-soft hover:border-copper hover:text-copper disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <p className="mt-3 text-xs text-tan">
                  3–20 characters. Lowercase letters, numbers and underscores only.
                </p>

                {usernameError && (
                  <p role="alert" className="mt-3 text-sm text-[#E07A85]">
                    {usernameError}
                  </p>
                )}
              </section>
            )}

            {/* NUMBERS */}

            <div
              className={`mt-12 grid border-y border-rule ${
                isOwner ? "grid-cols-3" : "grid-cols-2"
              }`}
            >
              {isOwner && (
                <div className="py-6 pr-4">
                  <p className="font-mono text-[11px] uppercase tracking-label text-tan">
                    Watchlist
                  </p>
                  <p className="mt-3 font-display text-5xl leading-none">
                    {watchlist.length}
                  </p>
                </div>
              )}

              <div
                className={`py-6 ${
                  isOwner ? "border-l border-rule pl-4 md:pl-6" : "pr-4"
                }`}
              >
                <p className="font-mono text-[11px] uppercase tracking-label text-tan">
                  Library
                </p>
                <p className="mt-3 font-display text-5xl leading-none">
                  {library.length}
                </p>
              </div>

              <div className="border-l border-rule py-6 pl-4 md:pl-6">
                <p className="font-mono text-[11px] uppercase tracking-label text-tan">
                  Completed
                </p>
                <p className="mt-3 font-display text-5xl leading-none">
                  {completedCount}
                </p>
              </div>
            </div>

            {/* MAIN TABS (watchlist is only for the owner) */}

            <div className="mt-12 flex flex-wrap gap-x-1 border-b border-rule">
              {isOwner && (
                <button
                  onClick={() => {
                    setActiveTab("watchlist");
                    setFilter("all");
                  }}
                  aria-pressed={tab === "watchlist"}
                  className={tabButton(tab === "watchlist")}
                >
                  {tab === "watchlist" && (
                    <span className="absolute inset-x-0 top-0 h-0.5 bg-copper" />
                  )}
                  Watchlist
                  <span
                    className={`ml-2 font-mono text-[11px] ${
                      tab === "watchlist" ? "text-copper" : "text-tan/70"
                    }`}
                  >
                    {watchlist.length}
                  </span>
                </button>
              )}

              <button
                onClick={() => {
                  setActiveTab("library");
                  setFilter("all");
                }}
                aria-pressed={tab === "library"}
                className={tabButton(tab === "library")}
              >
                {tab === "library" && (
                  <span className="absolute inset-x-0 top-0 h-0.5 bg-copper" />
                )}
                Library
                <span
                  className={`ml-2 font-mono text-[11px] ${
                    tab === "library" ? "text-copper" : "text-tan/70"
                  }`}
                >
                  {library.length}
                </span>
              </button>
            </div>

            {/* CATEGORY TABS WITH COUNTS */}

            <div
              role="group"
              aria-label="Category"
              className="mt-6 flex flex-wrap gap-x-6 gap-y-2"
            >
              {filters.map((item) => {
                const active = filter === item.value;
                return (
                  <button
                    key={item.value}
                    onClick={() => setFilter(item.value)}
                    aria-pressed={active}
                    className={`relative pb-2 text-xs font-medium uppercase tracking-label transition-colors duration-200 ease-soft ${
                      active ? "text-ivory" : "text-tan hover:text-ivory"
                    }`}
                  >
                    {item.label}
                    <span
                      className={`ml-2 font-mono text-[11px] ${
                        active ? "text-copper" : "text-tan/70"
                      }`}
                    >
                      {counts[item.value]}
                    </span>
                    {active && (
                      <span className="absolute inset-x-0 bottom-0 h-0.5 bg-copper" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* TITLES */}

            <section className="mt-10">
              {filteredItems.length === 0 ? (
                <div className="py-16 text-center">
                  <h2 className="font-display text-3xl">Nothing here yet</h2>
                  <p className="mt-3 text-sm text-tan">
                    This section doesn&rsquo;t have any titles yet.
                  </p>
                </div>
              ) : (
                <div className={gridClass}>
                  {filteredItems.map((item) => (
                    <Link
                      key={`${item.contentType}-${item.id}-${item.status}`}
                      href={
                        item.contentType === "movie"
                          ? `/movies/${item.id}`
                          : `/tv/${item.id}`
                      }
                      className="reveal group block min-w-0"
                    >
                      <div className="tilt relative aspect-[2/3] overflow-hidden rounded-sm border border-rule bg-leather shadow-poster hover:shadow-lift">
                        {item.poster_path ? (
                          <img
                            src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                            alt={item.title}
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
                          {item.title}
                        </h3>

                        <p className="mt-1 font-mono text-[11px] uppercase tracking-label text-tan">
                          {item.release_date
                            ? item.release_date.slice(0, 4)
                            : "N/A"}{" "}
                          · {item.rating.toFixed(1)}
                        </p>

                        <span
                          className={`mt-2 inline-block rounded-sm border px-2 py-0.5 font-mono text-[10px] uppercase tracking-label ${
                            tab === "watchlist"
                              ? "border-copper text-copper"
                              : stampClass(item.status)
                          }`}
                        >
                          {tab === "watchlist"
                            ? "In watchlist"
                            : item.status.replace("_", " ")}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}

export default function UserProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-transparent px-6 py-20 text-sm text-tan">
          Loading profile...
        </main>
      }
    >
      <UserProfileContent />
    </Suspense>
  );
}