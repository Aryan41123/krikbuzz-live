"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import CommentaryPanel from "@/components/CommentaryPanel";
import { useParams, useRouter } from "next/navigation";
import AskMatchPanel from "@/components/AskMatchPanel";
import Navbar from "@/components/Navbar";
import PredictionPanel from "@/components/PredictionPanel";
import Leaderboard from "@/components/Leaderboard";
import { useAuth } from "@/context/AuthContext";
import { getMatches, Match } from "@/services/match.services";
import { getMatchBalls } from "@/services/ball.service";
import { Ball } from "@/types/cricket";
import ChatPanel from "@/components/ChatPanel";
import { createMatchSocket } from "@/lib/socket";

const formatOvers = (legalBalls: number) => {
  return `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
};

const getBallLabel = (ball: Ball) => {
  if (ball.wicketType) return "WICKET";

  if (ball.extraType === "wide") return `WIDE +${ball.totalRuns}`;
  if (ball.extraType === "noBall") return `NO BALL +${ball.totalRuns}`;
  if (ball.extraType === "bye") return `BYE +${ball.totalRuns}`;
  if (ball.extraType === "legBye") return `LEG BYE +${ball.totalRuns}`;

  return `${ball.totalRuns} RUN${ball.totalRuns === 1 ? "" : "S"}`;
};

function LiveMatchContent() {
  const params = useParams<{ id: string }>();
  const matchId = params.id;

  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [match, setMatch] = useState<Match | null>(null);
  const [balls, setBalls] = useState<Ball[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);

  const lastSeq = useRef(0);
  const seenSeq = useRef(new Set<number>());

  // Keep only one copy of each delivery.
  const addBalls = useCallback((incoming: Ball[]) => {
    const newBalls = incoming
      .filter((ball) => {
        if (seenSeq.current.has(ball.seq)) return false;

        seenSeq.current.add(ball.seq);
        lastSeq.current = Math.max(lastSeq.current, ball.seq);

        return true;
      })
      .sort((a, b) => a.seq - b.seq);

    if (newBalls.length > 0) {
      setBalls((previous) =>
        [...previous, ...newBalls].sort((a, b) => a.seq - b.seq),
      );
    }
  }, []);

  // Load the match and its existing deliveries.
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    let cancelled = false;

    const loadMatch = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getMatches();

        const selectedMatch = response.matches.find(
          (item) => item.matchId === matchId,
        );

        if (!selectedMatch) {
          throw new Error("Match not found");
        }

        const ballResponse = await getMatchBalls(matchId, 0);

        if (cancelled) return;

        setMatch(selectedMatch);
        addBalls(ballResponse.balls || []);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load match");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadMatch();

    return () => {
      cancelled = true;
    };
  }, [matchId, user, authLoading, router, addBalls]);

  // Connect to Socket.IO after initial data is loaded.
  useEffect(() => {
    if (!match || loading) return;

    const socket = createMatchSocket();

    socket.on("connect", () => {
      setConnected(true);

      // Ask the server for any balls missed while disconnected.
      socket.emit(
        "match:join",
        {
          matchId,
          since: lastSeq.current,
        },
        (response: { balls?: Ball[] } | Ball[]) => {
          const catchupBalls = Array.isArray(response)
            ? response
            : response?.balls || [];

          addBalls(catchupBalls);
        },
      );
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("connect_error", () => {
      setConnected(false);
    });

    socket.on("ball", (ball: Ball) => {
      if (ball.matchId === matchId) {
        addBalls([ball]);
      }
    });

    socket.connect();

    return () => {
      socket.disconnect();
    };
  }, [match, matchId, loading, addBalls]);

  if (authLoading || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080f1c] text-white">
        Loading match...
      </main>
    );
  }

  if (error || !match) {
    return (
      <main className="min-h-screen bg-[#080f1c] p-8 text-white">
        <p className="text-red-400">{error || "Match not found"}</p>
        <button
          onClick={() => router.push("/dashboard")}
          className="mt-4 text-green-400"
        >
          Back to dashboard
        </button>
      </main>
    );
  }

  const innings = match.innings[match.currentInnings - 1];

  // Derive the current innings score from its saved deliveries.
  const currentInningsBalls = balls.filter(
    (ball) => ball.innings === match.currentInnings,
  );

  const runs = currentInningsBalls.reduce(
    (total, ball) => total + ball.totalRuns,
    0,
  );

  const wickets = currentInningsBalls.filter((ball) =>
    Boolean(ball.wicketType),
  ).length;

  const legalBalls = currentInningsBalls.filter((ball) => ball.isLegal).length;

  const extras = currentInningsBalls.reduce(
    (total, ball) => total + (ball.extraRuns ?? 0),
    0,
  );

  const runRate =
    legalBalls > 0 ? ((runs / legalBalls) * 6).toFixed(2) : "0.00";

  const commentary = [...currentInningsBalls].reverse();

  const nextOver = Math.floor(legalBalls / 6) + 1;
  const overInProgress = currentInningsBalls.some(
    (ball) => ball.over === nextOver
  );
  const predictionDisabled =
    match.status !== "live" ||
    !innings ||
    innings.isComplete ||
    overInProgress ||
    nextOver > match.oversLimit;

  const teamA = match.teams[0]?.name ?? "Team A";
  const teamB = match.teams[1]?.name ?? "Team B";
  const battingTeam =
    match.teams[
      innings?.battingTeamIndex ?? (match.currentInnings === 1 ? 0 : 1)
    ]?.name ?? "Batting Team";

  return (
    <main className="min-h-screen bg-[#080f1c] text-white">
      <Navbar />

      <section className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-6 py-6 sm:px-8">
        {/* Match heading */}
        <div className="flex items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              {teamA} vs {teamB}
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              T20 • Innings {match.currentInnings}
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm font-medium">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                connected ? "bg-green-400" : "bg-red-400"
              }`}
            />
            <span className="text-gray-300">
              {connected ? "Connected" : "Reconnecting..."}
            </span>
          </div>
        </div>
        <div className="mt-6">
          <CommentaryPanel matchId={match.matchId} />
        </div>

        {/* Scoreboard */}
        <div className="rounded-xl border border-white/10 bg-[#111c2d] p-6">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="flex flex-col gap-2">
              <span
                className={`w-fit rounded-md px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${
                  match.status === "live"
                    ? "bg-red-500/15 text-red-400"
                    : "bg-white/10 text-gray-300"
                }`}
              >
                {match.status}
              </span>

              <div className="text-sm font-medium text-gray-400">
                {battingTeam} batting
              </div>

              <div className="text-5xl font-bold tracking-tight text-green-400">
                {runs}/{wickets}
              </div>

              <div className="text-sm text-gray-400">
                {formatOvers(legalBalls)} / {match.oversLimit} overs
              </div>
            </div>

            <div className="grid grow basis-0 grid-cols-3 gap-6">
              <div>
                <div className="text-sm text-gray-400">RR</div>
                <div className="mt-1 text-xl font-semibold">{runRate}</div>
              </div>

              <div>
                <div className="text-sm text-gray-400">Extras</div>
                <div className="mt-1 text-xl font-semibold">{extras}</div>
              </div>

              <div>
                <div className="text-sm text-gray-400">Status</div>
                <div className="mt-1 text-lg font-semibold">
                  {innings?.isComplete ? "Completed" : "In Progress"}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Two-column Match Centre */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          {/* Left column: Prediction + Commentary */}
          <div className="flex flex-col gap-5">
            <PredictionPanel
              matchId={match.matchId}
              innings={match.currentInnings}
              over={nextOver}
              disabled={predictionDisabled}
              overInProgress={overInProgress}
            />

            <div className="rounded-xl border border-white/10 bg-[#111c2d] p-6">
              <h2 className="text-lg font-bold">Latest commentary</h2>
              <p className="mt-1 text-xs text-gray-400">
                Latest deliveries appear automatically.
              </p>

              <div className="no-scrollbar mt-4 flex max-h-[400px] flex-col gap-3 overflow-y-auto pr-1">
                {commentary.length === 0 && (
                  <p className="text-sm text-gray-400">
                    Waiting for the first delivery...
                  </p>
                )}

                {commentary.map((ball, index) => (
                  <div
                    key={ball.seq}
                    className={`flex items-start justify-between gap-4 ${
                      index < commentary.length - 1
                        ? "border-b border-white/10 pb-3"
                        : ""
                    }`}
                  >
                    <div className="flex flex-col gap-1">
                      <div className="text-sm font-semibold">
                        {ball.over}.{ball.ballInOver}{" "}
                        <span className="font-medium text-gray-400">
                          {ball.bowler} to {ball.batter}
                        </span>
                      </div>
                      <p className="text-sm text-gray-400">
                        {getBallLabel(ball)}
                      </p>
                    </div>

                    <span
                      className={`text-lg font-bold ${
                        ball.wicketType
                          ? "text-red-400"
                          : ball.totalRuns === 4 || ball.totalRuns === 6
                            ? "text-green-400"
                            : "text-white"
                      }`}
                    >
                      {ball.wicketType ? "W" : ball.totalRuns}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* <CommentaryPanel matchId={match.matchId} /> */}
          </div>

          {/* Right column: Leaderboard + Fan Chat + Ask AI */}
          <div className="flex flex-col gap-5">
            <Leaderboard matchId={match.matchId} />
            <ChatPanel matchId={match.matchId} />
            <AskMatchPanel matchId={match.matchId} />
          </div>
        </div>
      </section>
    </main>
  );
}

export default function LiveMatchPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#080f1c] p-8 text-white">
          Loading match...
        </main>
      }
    >
      <LiveMatchContent />
    </Suspense>
  );
}
