"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import Navbar from "@/components/Navbar";
import { getMatches, Match } from "@/services/match.services";
import { createMatchSocket } from "@/lib/socket";
import { Ball } from "@/types/cricket";
import { useAuth } from "@/context/AuthContext";

function ArrowRightIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

const getActiveInnings = (match: Match) =>
  match.innings.find((item) => item.number === match.currentInnings) ??
  match.innings[match.currentInnings - 1];

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const seenBallKeys = useRef(new Set<string>());

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    getMatches()
      .then((response) => {
        setMatches(response.matches);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load matches");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [user, authLoading, router]);

  // Subscribe to live ball updates for active matches on the dashboard.
  useEffect(() => {
    if (loading || !user || matches.length === 0) return;

    const liveMatchIds = matches
      .filter((m) => m.status === "live")
      .map((m) => m.matchId);

    if (liveMatchIds.length === 0) return;

    const socket = createMatchSocket();

    socket.on("connect", () => {
      for (const id of liveMatchIds) {
        socket.emit("match:join", {
          matchId: id,
          since: Number.MAX_SAFE_INTEGER,
        });
      }
    });

    socket.on("ball", (ball: Ball & { isWicket?: boolean }) => {
      // If demo match reset to seq 1 after completing, refresh cleanly from API.
      if (ball.seq === 1 && seenBallKeys.current.size > 0) {
        seenBallKeys.current.clear();
        getMatches()
          .then((res) => setMatches(res.matches))
          .catch(() => {});
        return;
      }

      const key = `${ball.matchId}:${ball.seq}`;
      if (seenBallKeys.current.has(key)) return;
      seenBallKeys.current.add(key);

      setMatches((prev) =>
        prev.map((m) => {
          if (m.matchId !== ball.matchId) return m;

          return {
            ...m,
            innings: m.innings.map((inn) => {
              if (inn.number !== ball.innings) return inn;

              const runs = inn.runs + ball.totalRuns;
              const extras = inn.extras + (ball.extraRuns ?? 0);
              const wickets =
                inn.wickets + (ball.isWicket || ball.wicketType ? 1 : 0);
              const legalBalls = inn.legalBalls + (ball.isLegal ? 1 : 0);
              const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
              const runRate =
                legalBalls > 0 ? ((runs * 6) / legalBalls).toFixed(2) : "0.00";
              const isComplete =
                wickets >= 10 || legalBalls >= m.oversLimit * 6;

              return {
                ...inn,
                runs,
                extras,
                wickets,
                legalBalls,
                overs,
                runRate,
                isComplete,
              };
            }),
          };
        })
      );
    });

    socket.connect();

    return () => {
      socket.disconnect();
    };
  }, [loading, user, matches.length]);

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080f1c] text-white">
        Loading...
      </div>
    );
  }

  const featuredMatch =
    matches.find((m) => m.status === "live") ?? matches[0] ?? null;
  const otherMatches = featuredMatch
    ? matches.filter((m) => m.matchId !== featuredMatch.matchId)
    : [];

  return (
    <div className="min-h-screen bg-[#080f1c] text-white">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-8 sm:pb-16 sm:pt-10">
        {/* Page Heading */}
        <div className="mb-6 sm:mb-8">
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-green-400">
            Match dashboard
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-6xl">
            Live cricket, as it happens.
          </h1>
          <p className="mt-2.5 text-sm text-gray-400 sm:mt-3">
            {matches.length} {matches.length === 1 ? "match" : "matches"}
            <span className="px-2">•</span>
            Follow every ball, prediction and turning point.
          </p>
        </div>

        {loading && (
          <div className="rounded-xl border border-white/10 bg-[#111c2d] p-8 text-gray-400">
            Loading matches...
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-400">
            {error}
          </div>
        )}

        {!loading && !error && matches.length === 0 && (
          <div className="rounded-xl border border-white/10 bg-[#111c2d] p-8 text-gray-400">
            No matches available right now.
          </div>
        )}

        {/* Featured Match */}
        {!loading &&
          !error &&
          featuredMatch &&
          (() => {
            const innings = getActiveInnings(featuredMatch);
            const teamA = featuredMatch.teams[0]?.name ?? "Team A";
            const teamB = featuredMatch.teams[1]?.name ?? "Team B";
            const overs = innings?.overs ?? "0.0";
            const runRate = innings?.runRate ?? "0.00";

            return (
              <section
                aria-label="Featured live match"
                className="mb-5 overflow-hidden rounded-xl border border-white/10 bg-[#111c2d] px-4 py-5 sm:px-8 sm:py-7"
              >
                <div className="grid items-center gap-6 md:grid-cols-[0.9fr_1.1fr] md:gap-10">
                  <div className="flex flex-col justify-between md:min-h-56">
                    <div>
                      <div className="mb-4 flex flex-wrap items-center gap-3 sm:mb-6">
                        <span
                          className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-bold uppercase tracking-widest ${
                            featuredMatch.status === "live"
                              ? "bg-red-600 text-white"
                              : "bg-white/10 text-gray-300"
                          }`}
                        >
                          {featuredMatch.status === "live" && (
                            <span className="h-2 w-2 rounded-full bg-white" />
                          )}
                          {featuredMatch.status}
                        </span>

                        <span className="text-xs font-medium uppercase tracking-[0.18em] text-gray-400">
                          T20 • Innings {featuredMatch.currentInnings}
                        </span>
                      </div>

                      <div className="text-2xl font-semibold text-white sm:text-3xl">
                        {teamA}
                      </div>
                      <div className="py-1 text-sm font-medium text-gray-400">
                        vs
                      </div>
                      <div className="text-2xl font-semibold text-white sm:text-3xl">
                        {teamB}
                      </div>
                    </div>

                    <p className="mt-4 text-sm text-gray-400 sm:mt-6">
                      {featuredMatch.oversLimit} overs match
                      <span className="px-1.5">•</span>
                      Match ID: {featuredMatch.matchId}
                    </p>
                  </div>

                  <div className="border-t border-white/10 pt-5 md:border-l md:border-t-0 md:pl-10 md:pt-0">
                    <div className="flex items-center gap-3 sm:gap-4">
                      <div className="font-[family-name:var(--font-display)] text-6xl font-bold leading-[0.85] tracking-tight text-green-400 sm:text-[96px]">
                        {innings ? `${innings.runs}/${innings.wickets}` : "0/0"}
                      </div>
                      <img
                        alt="Red leather cricket ball with curved white stitched seams"
                        src="/assets/image-0b660772-272c-5923-9314-d970e6001258.webp"
                        className="size-12 shrink-0 object-contain sm:size-16"
                      />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-4 text-base font-semibold tracking-wide text-white sm:mt-5 sm:gap-8 sm:text-xl">
                      <span>{overs} OVERS</span>
                      <span className="h-6 border-l border-white/10 sm:h-7" />
                      <span>RR {runRate}</span>
                    </div>

                    <p className="mt-3 text-sm text-gray-400">
                      Extras: {innings?.extras ?? 0}
                      <span className="px-1.5">•</span>
                      {innings?.isComplete ? "Innings complete" : "In progress"}
                    </p>

                    <Link
                      href={`/matches/${featuredMatch.matchId}`}
                      className="mt-5 flex w-full items-center justify-between rounded-lg bg-green-500 px-5 py-3.5 text-base font-bold text-black transition hover:bg-green-400"
                    >
                      <span>View Match</span>
                      <ArrowRightIcon className="h-5 w-5" />
                    </Link>
                  </div>
                </div>
              </section>
            );
          })()}

        {/* Other Matches */}
        {!loading && !error && otherMatches.length > 0 && (
          <section aria-label="Other matches" className="space-y-4">
            {otherMatches.map((match) => {
              const innings = getActiveInnings(match);
              const teamA = match.teams[0]?.name ?? "Team A";
              const teamB = match.teams[1]?.name ?? "Team B";
              const overs = innings?.overs ?? "0.0";
              const runRate = innings?.runRate ?? "—";

              return (
                <article
                  key={match.matchId}
                  className="grid items-center gap-5 rounded-xl border border-white/10 bg-[#111c2d] px-4 py-5 sm:px-8 sm:py-6 md:grid-cols-[0.9fr_1.1fr] md:gap-8"
                >
                  <div className="border-b border-white/10 pb-5 md:border-b-0 md:border-r md:pb-0 md:pr-8">
                    <div className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-gray-400">
                      {match.status}
                    </div>
                    <div className="text-xl font-semibold text-white">
                      {teamA}
                    </div>
                    <div className="py-1 text-xs text-gray-400">vs</div>
                    <div className="text-xl font-semibold text-white">
                      {teamB}
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                    <div>
                      <div className="text-5xl font-extrabold text-green-400">
                        {innings ? `${innings.runs}/${innings.wickets}` : "0/0"}
                      </div>
                      <div className="mt-2 flex items-center gap-4 text-sm font-medium text-white">
                        <span>{overs} OVERS</span>
                        <span className="text-gray-400">RR {runRate}</span>
                      </div>
                      <p className="mt-2 text-sm text-gray-400">
                        {match.oversLimit} overs • Innings{" "}
                        {match.currentInnings}
                      </p>
                    </div>

                    <Link
                      href={`/matches/${match.matchId}`}
                      className="inline-flex w-full shrink-0 items-center justify-center gap-3 rounded-lg bg-green-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-green-400 sm:w-auto"
                    >
                      <span>View Match</span>
                      <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}
