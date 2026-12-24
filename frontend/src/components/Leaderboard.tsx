"use client";

import { useEffect, useState } from "react";
import {
  getLeaderboard,
  LeaderboardEntry,
} from "@/services/leaderboard.service";

export default function Leaderboard({
  matchId,
}: {
  matchId: string;
}) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadLeaderboard = async () => {
      try {
        const response = await getLeaderboard(matchId);

        if (!cancelled) {
          setEntries(response.leaderboard);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load leaderboard"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadLeaderboard();

    // Refresh periodically to show newly evaluated predictions.
    const interval = setInterval(loadLeaderboard, 10000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [matchId]);

  return (
    <section className="rounded-2xl border border-white/10 bg-[#111c2d] p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Match Leaderboard</h2>
        <span className="text-xs text-gray-400">Top fans</span>
      </div>

      {loading && (
        <p className="mt-5 text-sm text-gray-400">
          Loading leaderboard...
        </p>
      )}

      {error && (
        <p className="mt-5 text-sm text-red-400">{error}</p>
      )}

      {!loading && !error && entries.length === 0 && (
        <p className="mt-5 text-sm text-gray-400">
          No evaluated predictions yet. Be the first to participate!
        </p>
      )}

      {!loading && !error && entries.length > 0 && (
        <div className="mt-5 space-y-3">
          {entries.map((entry, index) => (
            <div
              key={entry.userId}
              className="flex items-center gap-3 rounded-lg bg-[#080f1c] p-3"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 font-bold">
                {entry.rank || index + 1}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  {entry.name}
                </p>
                <p className="text-xs text-gray-400">
                  {entry.correctPredictions} correct ·{" "}
                  {entry.totalPredictions} predictions
                </p>
              </div>

              <p className="font-bold text-green-400">
                {entry.points} pts
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}