
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type ContentType = "movie" | "tv" | "anime" | "kdrama";

type Props = {
  contentType: ContentType;
  contentId: number;
  compact?: boolean;
};

const statuses = [
  "unwatched",
  "watching",
  "completed",
  "on_hold",
  "dropped",
] as const;

export default function ContentTracker({
  contentType,
  contentId,
  compact = false,
}: Props) {
  const supabase = createClient();

  const [userId, setUserId] = useState<string | null>(null);
  const [watched, setWatched] = useState(false);
  const [watchlist, setWatchlist] = useState(false);
  const [status, setStatus] = useState("unwatched");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadTracking() {
      setLoading(true);
      setError("");

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (!active) return;

      if (authError || !authData.user) {
        setUserId(null);
        setLoading(false);
        return;
      }

      const currentUserId = authData.user.id;
      setUserId(currentUserId);

      const { data: listData, error: listError } = await supabase
        .from("watchlist")
        .select("id")
        .eq("user_id", currentUserId)
        .eq("content_type", contentType)
        .eq("movie_id", contentId)
        .maybeSingle();

      if (!active) return;

      if (listError) {
        setError(listError.message);
      } else {
        setWatchlist(!!listData);
      }

      if (contentType === "movie") {
        const { data, error: historyError } = await supabase
          .from("watch_history")
          .select("id")
          .eq("user_id", currentUserId)
          .eq("content_type", contentType)
          .eq("movie_id", contentId)
          .maybeSingle();

        if (!active) return;

        if (historyError) {
          setError(historyError.message);
        } else {
          setWatched(!!data);
        }
      } else {
        const { data, error: progressError } = await supabase
          .from("show_progress")
          .select("status")
          .eq("user_id", currentUserId)
          .eq("content_type", contentType)
          .eq("show_id", contentId)
          .maybeSingle();

        if (!active) return;

        if (progressError) {
          setError(progressError.message);
        } else {
          setStatus(data?.status ?? "unwatched");
        }
      }

      if (active) setLoading(false);
    }

    loadTracking();

    return () => {
      active = false;
    };
  }, [contentId, contentType, supabase]);

  async function toggleWatched() {
    if (!userId || contentType !== "movie" || saving) return;

    setSaving(true);
    setError("");

    if (watched) {
      const { error } = await supabase
        .from("watch_history")
        .delete()
        .eq("user_id", userId)
        .eq("content_type", contentType)
        .eq("movie_id", contentId);

      if (error) {
        setError(error.message);
      } else {
        setWatched(false);
      }
    } else {
      const { error } = await supabase
        .from("watch_history")
        .insert({
          user_id: userId,
          content_type: contentType,
          movie_id: contentId,
        });

      if (error) {
        setError(error.message);
      } else {
        setWatched(true);
        setWatchlist(false);

        const { error: deleteError } = await supabase
          .from("watchlist")
          .delete()
          .eq("user_id", userId)
          .eq("content_type", contentType)
          .eq("movie_id", contentId);

        if (deleteError) setError(deleteError.message);
      }
    }

    setSaving(false);
  }

  async function toggleWatchlist() {
    if (!userId || saving) return;

    setSaving(true);
    setError("");

    if (watchlist) {
      const { error } = await supabase
        .from("watchlist")
        .delete()
        .eq("user_id", userId)
        .eq("content_type", contentType)
        .eq("movie_id", contentId);

      if (error) {
        setError(error.message);
      } else {
        setWatchlist(false);
      }
    } else {
      const { error } = await supabase
        .from("watchlist")
        .insert({
          user_id: userId,
          content_type: contentType,
          movie_id: contentId,
        });

      if (error) {
        setError(error.message);
      } else {
        setWatchlist(true);
      }
    }

    setSaving(false);
  }

  async function updateStatus(newStatus: string) {
    if (!userId || contentType === "movie" || saving) return;

    setSaving(true);
    setError("");

    const { error } = await supabase
      .from("show_progress")
      .upsert(
        {
          user_id: userId,
          content_type: contentType,
          show_id: contentId,
          status: newStatus,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "user_id,content_type,show_id",
        }
      );

    if (error) {
      setError(error.message);
    } else {
      setStatus(newStatus);
    }

    setSaving(false);
  }

  if (loading) {
    return (
      <div className="mt-4 text-xs text-slate-400">
        Loading tracker...
      </div>
    );
  }

  if (!userId) {
    return (
      <div
        className={
          compact
            ? "mt-3"
            : "mt-8 rounded-xl border border-white/10 bg-[#0b101c] p-6"
        }
      >
        <p className="text-xs text-slate-400">
          Sign in to track your entertainment.
        </p>

        <Link
          href="/login"
          onClick={(e) => e.stopPropagation()}
          className="mt-3 inline-block rounded-lg bg-blue-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-600"
        >
          SIGN IN
        </Link>
      </div>
    );
  }

  if (compact) {
    return (
      <div
        className="mt-4 space-y-2"
        onClick={(e) => e.stopPropagation()}
      >
        {contentType === "movie" ? (
          <button
            onClick={toggleWatched}
            disabled={saving}
            className={`w-full rounded-lg px-3 py-2.5 text-xs font-bold transition disabled:opacity-50 ${
              watched
                ? "border border-green-500/40 bg-green-500/10 text-green-400"
                : "bg-blue-500 text-white hover:bg-blue-600"
            }`}
          >
            {saving
              ? "SAVING..."
              : watched
                ? "✓ WATCHED"
                : "MARK AS WATCHED"}
          </button>
        ) : (
          <select
            value={status}
            onChange={(e) => updateStatus(e.target.value)}
            disabled={saving}
            className="w-full rounded-lg border border-white/10 bg-[#050914] px-3 py-2.5 text-xs text-white outline-none focus:border-blue-500 disabled:opacity-50"
          >
            {statuses.map((item) => (
              <option key={item} value={item}>
                {item.replace("_", " ").toUpperCase()}
              </option>
            ))}
          </select>
        )}

        <button
          onClick={toggleWatchlist}
          disabled={saving}
          className="w-full rounded-lg border border-white/10 px-3 py-2.5 text-xs font-bold text-slate-300 transition hover:border-blue-500 hover:text-blue-400 disabled:opacity-50"
        >
          {watchlist ? "✓ IN WATCHLIST" : "+ ADD TO WATCHLIST"}
        </button>

        {error && (
          <p className="text-xs text-red-400">{error}</p>
        )}
      </div>
    );
  }

  return (
    <section className="mt-8 rounded-xl border border-white/10 bg-[#0b101c] p-6">
      <p className="text-xs font-bold tracking-[0.25em] text-blue-400">
        YOUR PERSONAL TRACKER
      </p>

      <h3 className="mt-3 text-xl font-bold text-white">
        My Progress
      </h3>

      {contentType === "movie" ? (
        <button
          onClick={toggleWatched}
          disabled={saving}
          className={`mt-5 rounded-lg px-6 py-3 text-sm font-bold transition disabled:opacity-50 ${
            watched
              ? "border border-green-500/40 bg-green-500/10 text-green-400"
              : "bg-blue-500 text-white hover:bg-blue-600"
          }`}
        >
          {saving
            ? "SAVING..."
            : watched
              ? "✓ WATCHED"
              : "MARK AS WATCHED"}
        </button>
      ) : (
        <div className="mt-5">
          <label className="mb-2 block text-sm text-slate-400">
            Show Status
          </label>

          <select
            value={status}
            onChange={(e) => updateStatus(e.target.value)}
            disabled={saving}
            className="w-full rounded-lg border border-white/10 bg-[#050914] px-4 py-3 text-sm text-white outline-none focus:border-blue-500 disabled:opacity-50"
          >
            {statuses.map((item) => (
              <option key={item} value={item}>
                {item.replace("_", " ").toUpperCase()}
              </option>
            ))}
          </select>

          {saving && (
            <p className="mt-2 text-xs text-slate-400">
              Saving progress...
            </p>
          )}
        </div>
      )}

      <button
        onClick={toggleWatchlist}
        disabled={saving}
        className="mt-4 block rounded-lg border border-white/10 px-6 py-3 text-sm font-bold text-slate-300 transition hover:border-blue-500 hover:text-blue-400 disabled:opacity-50"
      >
        {watchlist ? "✓ REMOVE FROM WATCHLIST" : "+ ADD TO WATCHLIST"}
      </button>

      {error && (
        <p className="mt-4 text-sm text-red-400">{error}</p>
      )}
    </section>
  );
}
