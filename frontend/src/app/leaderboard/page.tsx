"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { getMatches, Match } from "@/services/match.services";
import {
  getLeaderboard,
  LeaderboardEntry,
} from "@/services/leaderboard.service";

const getAccuracy = (entry: LeaderboardEntry) => {
  if (!entry.totalPredictions) return 0;
  return Math.round((entry.correctPredictions / entry.totalPredictions) * 100);
};

export default function LeaderboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState("demo");
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    getMatches()
      .then((response) => {
        setMatches(response.matches);
        if (response.matches.length > 0) {
          setSelectedMatchId(response.matches[0].matchId);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load matches");
      });
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user || !selectedMatchId) return;

    setLoading(true);
    setError("");

    getLeaderboard(selectedMatchId)
      .then((response) => {
        setEntries(response.leaderboard);
      })
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : "Failed to load leaderboard"
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, [user, selectedMatchId]);

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080f1c] text-white">
        Loading...
      </div>
    );
  }

  const selectedMatch =
    matches.find((m) => m.matchId === selectedMatchId) ?? matches[0];
  const matchTitle = selectedMatch
    ? `${selectedMatch.teams[0]?.name ?? "Team A"} vs ${
        selectedMatch.teams[1]?.name ?? "Team B"
      }`
    : selectedMatchId;

  const topEntry = entries[0] ?? null;

  return (
    <div className="min-h-screen bg-[#080f1c] text-white">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-8 sm:pb-16 sm:pt-10">
        {/* Heading */}
        <div className="mb-6 sm:mb-8">
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-green-400">
            Season standings
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Predict. Earn. Repeat.
          </h1>
          <p className="mt-2.5 text-sm text-gray-400 sm:mt-3">
            Fans climbing the table through sharp over-by-over calls.
          </p>
        </div>

        {/* Match Selector */}
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
          <label
            htmlFor="match-select"
            className="text-sm font-medium text-gray-300"
          >
            Match
          </label>
          <select
            id="match-select"
            value={selectedMatchId}
            onChange={(e) => setSelectedMatchId(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-[#111c2d] px-4 py-2.5 text-sm text-white outline-none focus:border-green-400 sm:w-auto sm:min-w-[260px]"
          >
            {matches.length === 0 ? (
              <option value="demo">demo</option>
            ) : (
              matches.map((match) => (
                <option key={match.matchId} value={match.matchId}>
                  {match.teams[0]?.name ?? "Team A"} vs{" "}
                  {match.teams[1]?.name ?? "Team B"} •{" "}
                  {match.status.charAt(0).toUpperCase() + match.status.slice(1)}
                </option>
              ))
            )}
          </select>
        </div>

        {/* Summary Strip */}
        <div className="mb-6 flex flex-wrap items-center gap-x-8 gap-y-2 rounded-xl border border-white/10 bg-[#111c2d] px-6 py-4 text-sm">
          {topEntry ? (
            <>
              <span className="font-semibold text-white">
                Top predictor {topEntry.name}
              </span>
              <span className="font-semibold text-white">
                {topEntry.points} points
              </span>
              <span className="font-semibold text-white">
                {getAccuracy(topEntry)}% accuracy
              </span>
              <span className="text-gray-400">
                {matches.length} {matches.length === 1 ? "match" : "matches"}
              </span>
            </>
          ) : (
            <span className="text-gray-400">
              No evaluated predictions yet for {matchTitle}.
            </span>
          )}
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Leaderboard Section */}
        <div className="sm:rounded-xl sm:border sm:border-white/10 sm:bg-[#111c2d] sm:p-6">
          <h2 className="text-sm font-semibold text-gray-300">
            Predictor leaderboard • {matchTitle}
          </h2>

          {loading ? (
            <p className="mt-6 text-sm text-gray-400">Loading leaderboard...</p>
          ) : entries.length === 0 ? (
            <p className="mt-6 text-sm text-gray-400">
              Predictions are scored once each over is completed.
            </p>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="mt-4 space-y-3 sm:hidden">
                {entries.map((entry) => {
                  const isYou = entry.userId === user._id;
                  const accuracy = getAccuracy(entry);

                  return (
                    <div
                      key={entry.userId}
                      className="flex items-start gap-3.5 rounded-xl border border-white/10 bg-[#111c2d] p-4"
                    >
                      <div
                        className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                          isYou
                            ? "bg-green-500 text-black"
                            : "bg-white/10 text-gray-300"
                        }`}
                      >
                        {entry.rank}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-white">
                            {entry.name}
                          </span>
                          {isYou && (
                            <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                              YOU
                            </span>
                          )}
                        </div>

                        <p className="mt-1.5 text-xs leading-relaxed text-gray-400">
                          {entry.correctPredictions} correct calls •{" "}
                          {entry.points} points • {accuracy}% accuracy •{" "}
                          {entry.totalPredictions} calls
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="mt-5 hidden overflow-x-auto sm:block">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs font-medium text-gray-400">
                      <th className="pb-3 pr-4">Rank</th>
                      <th className="pb-3 pr-4">Predictor</th>
                      <th className="pb-3 pr-4 text-right">Correct calls</th>
                      <th className="pb-3 pr-4 text-right">Points</th>
                      <th className="pb-3 pr-4 text-right">Accuracy</th>
                      <th className="pb-3 text-right">Total calls</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((entry) => {
                      const isYou = entry.userId === user._id;
                      const accuracy = getAccuracy(entry);

                      return (
                        <tr
                          key={entry.userId}
                          className={`border-b border-white/10 last:border-b-0 ${
                            isYou ? "bg-white/[0.04]" : ""
                          }`}
                        >
                          <td className="py-3.5 pr-4 font-medium text-gray-300">
                            {entry.rank}
                          </td>
                          <td className="py-3.5 pr-4">
                            <div className="flex items-center gap-2.5">
                              <span className="font-semibold text-white">
                                {entry.name}
                              </span>
                              {isYou && (
                                <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                                  YOU
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 text-right text-gray-300">
                            {entry.correctPredictions}
                          </td>
                          <td className="py-3.5 pr-4 text-right font-semibold text-white">
                            {entry.points}
                          </td>
                          <td className="py-3.5 pr-4 text-right text-gray-300">
                            {accuracy}%
                          </td>
                          <td className="py-3.5 text-right text-gray-300">
                            {entry.totalPredictions}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          <p className="mt-5 text-xs text-gray-400">
            Points update after each over is completed.
          </p>
        </div>
      </main>
    </div>
  );
}
