"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";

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

  const runRate =
    legalBalls > 0 ? ((runs / legalBalls) * 6).toFixed(2) : "0.00";

  const commentary = [...currentInningsBalls].reverse();

  const nextOver = Math.floor(legalBalls / 6) + 1;
  const predictionDisabled =
    match.status !== "live" ||
    !innings ||
    innings.isComplete ||
    nextOver > match.oversLimit;

  return (
    <main className="min-h-screen bg-[#080f1c] text-white">
      <Navbar />

      <section className="mx-auto max-w-5xl px-4 py-8">
        {/* Match heading */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-400">
              {match.teams[0]?.name ?? "Team A"} vs{" "}
              {match.teams[1]?.name ?? "Team B"}
            </p>
            <h1 className="mt-1 text-2xl font-bold">Live Match Centre</h1>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                connected ? "bg-green-400" : "bg-red-400"
              }`}
            />
            <span className="text-gray-400">
              {connected ? "Connected" : "Reconnecting..."}
            </span>
          </div>
        </div>

        {/* Scoreboard */}
        <div className="mt-7 rounded-2xl border border-white/10 bg-[#111c2d] p-6">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-400">
              {match.teams[
                innings?.battingTeamIndex ??
                  (match.currentInnings === 1 ? 0 : 1)
              ]?.name ?? "Batting Team"}
            </span>

            <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-400">
              {match.status.toUpperCase()}
            </span>
          </div>

          <div className="mt-5">
            <p className="text-5xl font-bold tracking-tight">
              {runs}/{wickets}
            </p>

            <p className="mt-2 text-gray-400">
              Overs: {formatOvers(legalBalls)} / {match.oversLimit}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/10 pt-5">
            <div>
              <p className="text-xs text-gray-400">Run Rate</p>
              <p className="mt-1 text-xl font-semibold">{runRate}</p>
            </div>

            <div>
              <p className="text-xs text-gray-400">Innings Status</p>
              <p className="mt-1 text-xl font-semibold">
                {innings?.isComplete ? "Completed" : "In Progress"}
              </p>
            </div>
          </div>
        </div>

        {/* Predictions & Leaderboard */}
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <PredictionPanel
            matchId={match.matchId}
            innings={match.currentInnings}
            over={nextOver}
            disabled={predictionDisabled}
          />

          <Leaderboard matchId={match.matchId} />
        </div>
        <div className="mt-8">
          <ChatPanel matchId={match.matchId} />
        </div>

        {/* Commentary */}
        <div className="mt-8">
          <h2 className="text-xl font-bold">Ball-by-Ball Commentary</h2>

          <p className="mt-1 text-sm text-gray-400">
            Latest deliveries appear automatically.
          </p>

          <div className="mt-5 space-y-3">
            {commentary.length === 0 && (
              <div className="rounded-xl border border-white/10 bg-[#111c2d] p-5 text-gray-400">
                Waiting for the first delivery...
              </div>
            )}

            {commentary.map((ball) => (
              <div
                key={ball.seq}
                className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#111c2d] p-4"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/5 text-sm font-bold">
                  {ball.over}.{ball.ballInOver}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {ball.bowler} to {ball.batter}
                  </p>
                  <p className="mt-1 text-sm text-gray-400">
                    {getBallLabel(ball)}
                  </p>
                </div>

                <span
                  className={`font-bold ${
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
