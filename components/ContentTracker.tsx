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
      <div className="mt-4 font-mono text-[11px] uppercase tracking-label text-tan">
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
            : "mt-8 rounded-sm border border-rule bg-umber p-6"
        }
      >
        <p className="text-xs text-tan">
          Sign in to track your entertainment.
        </p>

        <Link
          href="/login"
          onClick={(e) => e.stopPropagation()}
          className="mt-3 inline-block rounded-sm bg-copper px-4 py-2 text-[11px] font-semibold uppercase tracking-label text-charcoal transition-colors duration-200 ease-soft hover:bg-copper-hover active:bg-copper-active"
        >
          Sign in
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
            className={`w-full rounded-sm px-3 py-2.5 text-[11px] font-semibold uppercase tracking-label transition-colors duration-200 ease-soft disabled:opacity-50 ${
              watched
                ? "border border-oxblood bg-oxblood/25 text-ivory"
                : "bg-copper text-charcoal hover:bg-copper-hover active:bg-copper-active"
            }`}
          >
            {saving
              ? "Saving..."
              : watched
                ? "✓ Watched"
                : "Mark as watched"}
          </button>
        ) : (
          <select
            value={status}
            onChange={(e) => updateStatus(e.target.value)}
            disabled={saving}
            className="w-full rounded-sm border border-rule bg-umber px-3 py-2.5 text-[11px] uppercase tracking-label text-ivory outline-none transition-colors focus:border-copper disabled:opacity-50"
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
          className="w-full rounded-sm border border-rule px-3 py-2.5 text-[11px] font-semibold uppercase tracking-label text-tan transition-colors duration-200 ease-soft hover:border-copper hover:text-copper disabled:opacity-50"
        >
          {watchlist ? "✓ In watchlist" : "+ Add to watchlist"}
        </button>

        {error && <p className="text-xs text-[#E07A85]">{error}</p>}
      </div>
    );
  }

  return (
    <section className="mt-8 rounded-sm border border-rule bg-umber p-6">
      <p className="font-mono text-[11px] uppercase tracking-label text-copper">
        Your personal tracker
      </p>

      <h3 className="mt-3 font-display text-3xl text-ivory">My Progress</h3>

      {contentType === "movie" ? (
        <button
          onClick={toggleWatched}
          disabled={saving}
          className={`mt-5 rounded-sm px-6 py-3 text-xs font-semibold uppercase tracking-label transition-colors duration-200 ease-soft disabled:opacity-50 ${
            watched
              ? "border border-oxblood bg-oxblood/25 text-ivory"
              : "bg-copper text-charcoal hover:bg-copper-hover active:bg-copper-active"
          }`}
        >
          {saving
            ? "Saving..."
            : watched
              ? "✓ Watched"
              : "Mark as watched"}
        </button>
      ) : (
        <div className="mt-5">
          <label className="mb-2 block font-mono text-[11px] uppercase tracking-label text-tan">
            Show status
          </label>

          <select
            value={status}
            onChange={(e) => updateStatus(e.target.value)}
            disabled={saving}
            className="w-full rounded-sm border border-rule bg-charcoal px-4 py-3 text-sm uppercase tracking-label text-ivory outline-none transition-colors focus:border-copper disabled:opacity-50"
          >
            {statuses.map((item) => (
              <option key={item} value={item}>
                {item.replace("_", " ").toUpperCase()}
              </option>
            ))}
          </select>

          {saving && (
            <p className="mt-2 text-xs text-tan">Saving progress...</p>
          )}
        </div>
      )}

      <button
        onClick={toggleWatchlist}
        disabled={saving}
        className="mt-4 block rounded-sm border border-rule px-6 py-3 text-xs font-semibold uppercase tracking-label text-tan transition-colors duration-200 ease-soft hover:border-copper hover:text-copper disabled:opacity-50"
      >
        {watchlist ? "✓ Remove from watchlist" : "+ Add to watchlist"}
      </button>

      {error && <p className="mt-4 text-sm text-[#E07A85]">{error}</p>}
    </section>
  );
}