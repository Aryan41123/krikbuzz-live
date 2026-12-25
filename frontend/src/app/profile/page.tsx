"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { getMatches, Match } from "@/services/match.services";
import {
  getLeaderboard,
  LeaderboardEntry,
} from "@/services/leaderboard.service";

interface MatchSummary {
  match: Match;
  entry: LeaderboardEntry | null;
  totalPredictors: number;
}

const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
};

export default function ProfilePage() {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();

  const [summaries, setSummaries] = useState<MatchSummary[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    let active = true;

    const loadProfileStats = async () => {
      try {
        const { matches } = await getMatches();
        const results = await Promise.all(
          matches.map(async (match) => {
            try {
              const { leaderboard } = await getLeaderboard(match.matchId);
              const entry =
                leaderboard.find((item) => item.userId === user._id) ?? null;
              return { match, entry, totalPredictors: leaderboard.length };
            } catch {
              return { match, entry: null, totalPredictors: 0 };
            }
          })
        );

        if (active) {
          setSummaries(results);
        }
      } catch {
        // Keep profile usable even if match stats fail to load.
      } finally {
        if (active) {
          setLoadingStats(false);
        }
      }
    };

    loadProfileStats();

    return () => {
      active = false;
    };
  }, [user, authLoading, router]);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080f1c] text-white">
        Loading...
      </div>
    );
  }

  const totalPoints = summaries.reduce(
    (sum, s) => sum + (s.entry?.points ?? 0),
    0
  );
  const totalCorrect = summaries.reduce(
    (sum, s) => sum + (s.entry?.correctPredictions ?? 0),
    0
  );
  const totalCalls = summaries.reduce(
    (sum, s) => sum + (s.entry?.totalPredictions ?? 0),
    0
  );
  const accuracy =
    totalCalls > 0 ? Math.round((totalCorrect / totalCalls) * 100) : 0;

  const rankedSummaries = summaries.filter((s) => s.entry !== null);
  const bestSummary = rankedSummaries.reduce<MatchSummary | null>(
    (best, curr) => {
      if (!best || (curr.entry?.rank ?? 999) < (best.entry?.rank ?? 999)) {
        return curr;
      }
      return best;
    },
    null
  );

  const liveMatch = summaries.find((s) => s.match.status === "live")?.match;

  return (
    <div className="min-h-screen bg-[#080f1c] text-white">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-8 sm:pb-16 sm:pt-10">
        {/* Top Heading + Logout */}
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4 sm:mb-8">
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-green-400">
              {user.role} profile
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Your match record
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              Every call, every over, all season long.
            </p>
          </div>

          {/* <button
            onClick={handleLogout}
            className="rounded-lg border border-white/10 bg-[#111c2d] px-4 py-2 text-sm font-semibold text-gray-200 transition hover:border-red-500/40 hover:bg-red-600/15 hover:text-red-400"
          >
            Logout
          </button> */}
        </div>

        {/* Profile Banner Card */}
        <div className="mb-6 flex flex-col justify-between gap-6 rounded-xl border border-white/10 bg-[#111c2d] p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="flex size-16 shrink-0 items-center justify-center rounded-full bg-green-500 text-xl font-extrabold text-black">
              {getInitials(user.name)}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="truncate text-xl font-bold text-white sm:text-2xl">
                  {user.name}
                </h2>
                {bestSummary?.entry ? (
                  <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold text-white">
                    Rank #{bestSummary.entry.rank}
                  </span>
                ) : (
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold uppercase text-green-400">
                    {user.role}
                  </span>
                )}
              </div>

              <p className="mt-1 truncate text-sm text-gray-400">
                {user.email} • Krikbuzz {user.role}
              </p>

              {liveMatch && (
                <p className="mt-1.5 text-xs font-medium text-gray-300">
                  Following {liveMatch.teams[0]?.name ?? "Team A"} vs{" "}
                  {liveMatch.teams[1]?.name ?? "Team B"} live
                </p>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#080f1c]/60 px-5 py-3.5 sm:min-w-[200px]">
            <div className="text-lg font-bold text-white">
              {loadingStats ? "..." : `${totalCalls} calls`}
            </div>
            <div className="text-xs text-gray-400">
              Evaluated predictions
            </div>
          </div>
        </div>

        {/* 4-Card Stats Row */}
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#111c2d] p-5">
            <p className="text-xs text-gray-400">Total points</p>
            <p className="mt-2 text-3xl font-extrabold text-green-400">
              {loadingStats ? "..." : totalPoints}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Across {summaries.length}{" "}
              {summaries.length === 1 ? "match" : "matches"}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111c2d] p-5">
            <p className="text-xs text-gray-400">Prediction accuracy</p>
            <p className="mt-2 text-3xl font-extrabold text-white">
              {loadingStats ? "..." : `${accuracy}%`}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              {totalCorrect} correct calls
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111c2d] p-5">
            <p className="text-xs text-gray-400">Best match rank</p>
            <p className="mt-2 text-3xl font-extrabold text-white">
              {loadingStats
                ? "..."
                : bestSummary?.entry
                  ? `#${bestSummary.entry.rank}`
                  : "—"}
            </p>
            <p className="mt-1 truncate text-xs text-gray-400">
              {bestSummary
                ? `${bestSummary.match.teams[0]?.name ?? "Team A"} vs ${
                    bestSummary.match.teams[1]?.name ?? "Team B"
                  }`
                : "No ranked match yet"}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111c2d] p-5">
            <p className="text-xs text-gray-400">Account role</p>
            <p className="mt-2 text-3xl font-extrabold capitalize text-green-400">
              {user.role}
            </p>
            <p className="mt-1 truncate text-xs text-gray-400">{user.email}</p>
          </div>
        </div>

        {/* Bottom 2-Column Section */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.35fr_0.65fr]">
          {/* Left: Account & Match Activity */}
          <div className="rounded-xl border border-white/10 bg-[#111c2d] p-6">
            <h2 className="text-base font-bold text-white">Match activity</h2>
            <p className="mt-1 text-xs text-gray-400">
              Your evaluated prediction standings by fixture
            </p>

            {loadingStats ? (
              <p className="mt-6 text-sm text-gray-400">Loading activity...</p>
            ) : summaries.length === 0 ? (
              <p className="mt-6 text-sm text-gray-400">
                No matches available yet.
              </p>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs font-medium text-gray-400">
                      <th className="pb-3 pr-4">Match</th>
                      <th className="pb-3 pr-4">Status</th>
                      <th className="pb-3 pr-4 text-right">Your calls</th>
                      <th className="pb-3 text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summaries.map(({ match, entry }) => {
                      const title = `${match.teams[0]?.name ?? "Team A"} vs ${
                        match.teams[1]?.name ?? "Team B"
                      }`;

                      return (
                        <tr
                          key={match.matchId}
                          className="border-b border-white/10 last:border-b-0"
                        >
                          <td className="py-3.5 pr-4">
                            <Link
                              href={`/matches/${match.matchId}`}
                              className="font-semibold text-white transition hover:text-green-400"
                            >
                              {title}
                            </Link>
                            <div className="text-xs text-gray-400">
                              {match.oversLimit} overs • Innings{" "}
                              {match.currentInnings}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                match.status === "live"
                                  ? "bg-green-500/15 text-green-400"
                                  : "bg-white/10 text-gray-300"
                              }`}
                            >
                              {match.status}
                            </span>
                          </td>
                          <td className="py-3.5 pr-4 text-right text-gray-300">
                            {entry ? `${entry.correctPredictions}/${entry.totalPredictions}` : "0"}
                          </td>
                          <td className="py-3.5 text-right font-semibold text-green-400">
                            {entry ? `+${entry.points}` : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Right: Season Progress + Account Details */}
          <div className="flex flex-col gap-5">
            <div className="rounded-xl border border-white/10 bg-[#111c2d] p-6">
              <h2 className="text-base font-bold text-white">
                Season progress
              </h2>
              <p className="mt-1 text-xs text-gray-400">
                Prediction performance so far
              </p>

              <div className="mt-5 space-y-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Correct calls</span>
                  <span className="font-semibold text-white">
                    {totalCorrect} / {totalCalls}
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Accuracy</span>
                    <span className="font-semibold text-white">
                      {accuracy}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-green-500 transition-all"
                      style={{ width: `${accuracy}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-white/10 pt-4">
                  <span className="text-gray-400">Best position</span>
                  <span className="font-semibold text-white">
                    {bestSummary?.entry
                      ? `#${bestSummary.entry.rank} of ${bestSummary.totalPredictors} fans`
                      : "No rank yet"}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#111c2d] p-6">
              <h2 className="text-base font-bold text-white">Account details</h2>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-gray-400">Name</span>
                  <span className="truncate font-medium text-white">
                    {user.name}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-gray-400">Email</span>
                  <span className="truncate font-medium text-white">
                    {user.email}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-gray-400">Role</span>
                  <span className="font-medium capitalize text-green-400">
                    {user.role}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
