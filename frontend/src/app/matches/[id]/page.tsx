"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AskMatchPanel from "@/components/AskMatchPanel";
import Navbar from "@/components/Navbar";
import PredictionPanel from "@/components/PredictionPanel";
import Leaderboard from "@/components/Leaderboard";
import { useAuth } from "@/context/AuthContext";
import { getMatches, Match } from "@/services/match.services";
import { getMatchBalls } from "@/services/ball.service";
import { Commentary, getCommentary } from "@/services/commentary.service";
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
  const [commentaryMap, setCommentaryMap] = useState<Record<number, string>>({});
  const [activeTab, setActiveTab] = useState<"commentary" | "predict" | "chat" | "ask">("commentary");
  const [sideTab, setSideTab] = useState<"predict" | "table" | "chat" | "ask">("predict");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);

  const lastSeq = useRef(0);
  const seenSequences = useRef(new Set<number>());

  const addBalls = useCallback((incomingBalls: Ball[]) => {
    if (!incomingBalls.length) return;

    const freshBalls: Ball[] = [];

    for (const ball of incomingBalls) {
      if (!seenSequences.current.has(ball.seq)) {
        seenSequences.current.add(ball.seq);
        freshBalls.push(ball);
      }

      if (ball.seq > lastSeq.current) {
        lastSeq.current = ball.seq;
      }
    }

    if (freshBalls.length > 0) {
      setBalls((previous) =>
        [...previous, ...freshBalls].sort((a, b) => a.seq - b.seq)
      );
    }
  }, []);

  // Load initial match details, ball history, and commentary.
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
          (item) => item.matchId === matchId
        );

        if (!selectedMatch) {
          throw new Error("Match not found");
        }

        const [ballResponse, commentaryResponse] = await Promise.all([
          getMatchBalls(matchId, 0),
          getCommentary(matchId, 0).catch(() => ({ commentary: [] })),
        ]);

        if (cancelled) return;

        setMatch(selectedMatch);
        addBalls(ballResponse.balls || []);

        const initialMap: Record<number, string> = {};
        for (const item of commentaryResponse.commentary || []) {
          initialMap[item.ballSeq] = item.text;
        }
        setCommentaryMap(initialMap);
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
        }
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

    socket.on("commentary", (item: Commentary) => {
      if (item.matchId === matchId) {
        setCommentaryMap((prev) => ({
          ...prev,
          [item.ballSeq]: item.text,
        }));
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

  const currentInningsBalls = balls.filter(
    (ball) => ball.innings === match.currentInnings
  );

  const runs = currentInningsBalls.reduce(
    (total, ball) => total + ball.totalRuns,
    0
  );

  const wickets = currentInningsBalls.filter((ball) =>
    Boolean(ball.wicketType)
  ).length;

  const legalBalls = currentInningsBalls.filter((ball) => ball.isLegal).length;

  const extras = currentInningsBalls.reduce(
    (total, ball) => total + (ball.extraRuns ?? 0),
    0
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

      <section className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 pb-24 pt-5 sm:gap-5 sm:px-8 sm:pb-12 sm:pt-6">
        {/* Match heading */}
        <div className="flex flex-wrap items-start justify-between gap-3 sm:items-center sm:gap-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {teamA} vs {teamB}
            </h1>
            <p className="mt-1 text-xs text-gray-400 sm:text-sm">
              T20 • Innings {match.currentInnings}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium sm:text-sm">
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

        {/* Scoreboard */}
        <div className="rounded-xl border border-white/10 bg-[#111c2d] p-4 sm:p-6">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-6">
            <div className="flex flex-col gap-1.5 sm:gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-fit rounded px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                    match.status === "live"
                      ? "bg-red-500/15 text-red-400"
                      : "bg-white/10 text-gray-300"
                  }`}
                >
                  {match.status}
                </span>
                <span className="text-xs font-medium text-gray-400">
                  {battingTeam} batting
                </span>
              </div>

              <div className="font-[family-name:var(--font-display)] text-5xl font-bold tracking-tight text-green-400 tabular-nums sm:text-6xl">
                {runs}/{wickets}
              </div>

              <div className="text-xs text-gray-400 tabular-nums sm:text-sm">
                {formatOvers(legalBalls)} / {match.oversLimit} overs
              </div>
            </div>

            <div className="grid w-full grid-cols-3 gap-3 border-t border-white/10 pt-4 sm:w-auto sm:grow sm:basis-0 sm:gap-6 sm:border-t-0 sm:pt-0">
              <div>
                <div className="text-xs text-gray-400 sm:text-sm">CRR</div>
                <div className="mt-1 text-lg font-semibold tabular-nums sm:text-xl">
                  {runRate}
                </div>
              </div>

              <div>
                <div className="text-xs text-gray-400 sm:text-sm">Extras</div>
                <div className="mt-1 text-lg font-semibold tabular-nums sm:text-xl">
                  {extras}
                </div>
              </div>

              <div>
                <div className="text-xs text-gray-400 sm:text-sm">Status</div>
                <div className="mt-1 text-sm font-semibold sm:text-lg">
                  {innings?.isComplete ? "Completed" : "In Progress"}
                </div>
              </div>
            </div>
          </div>

          {currentInningsBalls.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
              <span className="mr-1 text-xs font-medium text-gray-400">
                Recent:
              </span>
              {currentInningsBalls.slice(-6).map((ball) => {
                const label = ball.wicketType
                  ? "W"
                  : ball.extraType === "wide"
                    ? `${ball.totalRuns}wd`
                    : ball.extraType === "noBall"
                      ? `${ball.totalRuns}nb`
                      : `${ball.totalRuns}`;

                return (
                  <span
                    key={ball.seq}
                    className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1.5 text-xs font-bold tabular-nums ${
                      ball.wicketType
                        ? "bg-red-500/20 text-red-400"
                        : ball.totalRuns === 4 || ball.totalRuns === 6
                          ? "bg-green-500/20 text-green-400"
                          : "bg-white/10 text-gray-200"
                    }`}
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Mobile Tab Switcher */}
        <div className="flex border-b border-white/10 text-sm font-medium lg:hidden">
          {[
            { id: "commentary", label: "Commentary" },
            { id: "predict", label: "Predict & Table" },
            { id: "chat", label: "Chat" },
            { id: "ask", label: "Q&A" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setActiveTab(tab.id as "commentary" | "predict" | "chat" | "ask")
              }
              className={`flex-1 border-b-2 py-2.5 text-center transition ${
                activeTab === tab.id
                  ? "border-green-400 text-green-400"
                  : "border-transparent text-gray-400 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Broadcast Two-Column Match Centre */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.35fr_0.85fr]">
          {/* Primary Column: Commentary */}
          <div
            className={`${
              activeTab === "commentary" ? "block" : "hidden"
            } lg:block`}
          >
            <div className="rounded-xl border border-white/10 bg-[#111c2d] p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-base font-bold uppercase tracking-wider text-gray-200">
                  Ball-by-Ball
                </h2>
                <span className="text-xs text-gray-400 tabular-nums">
                  {commentary.length} {commentary.length === 1 ? "ball" : "balls"}
                </span>
              </div>

              <div className="no-scrollbar mt-4 flex max-h-[560px] flex-col gap-3.5 overflow-y-auto pr-1">
                {commentary.length === 0 && (
                  <p className="py-8 text-center text-sm text-gray-400">
                    Waiting for the first delivery...
                  </p>
                )}

                {commentary.map((ball, index) => {
                  const batterName =
                    ball.batter ||
                    (ball as Ball & { batsman?: string }).batsman ||
                    "Batter";

                  return (
                    <div
                      key={ball.seq}
                      className={`flex items-start gap-3 ${
                        index < commentary.length - 1
                          ? "border-b border-white/10 pb-3.5"
                          : ""
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                          ball.wicketType
                            ? "bg-red-500/20 text-red-400"
                            : ball.totalRuns === 4 || ball.totalRuns === 6
                              ? "bg-green-500/20 text-green-400"
                              : "bg-white/10 text-gray-200"
                        }`}
                      >
                        {ball.wicketType ? "W" : ball.totalRuns}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-gray-300 tabular-nums">
                          {ball.over}.{ball.ballInOver} ·{" "}
                          <span className="font-normal text-gray-400">
                            {ball.bowler} to {batterName}
                          </span>
                        </div>
                        <p className="mt-1 text-sm leading-relaxed text-gray-200">
                          {commentaryMap[ball.seq] || getBallLabel(ball)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Secondary Column: Tabbed on Desktop, Tab-filtered on Mobile */}
          <div className="flex flex-col gap-4">
            {/* Desktop Side Tabs */}
            <div className="hidden grid-cols-4 rounded-lg border border-white/10 bg-[#111c2d] p-1 text-xs font-semibold lg:grid">
              {[
                { id: "predict", label: "Predict" },
                { id: "table", label: "Table" },
                { id: "chat", label: "Chat" },
                { id: "ask", label: "Q&A" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    setSideTab(tab.id as "predict" | "table" | "chat" | "ask")
                  }
                  className={`rounded-md py-2 transition ${
                    sideTab === tab.id
                      ? "bg-green-500 text-black"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div
              className={`${
                activeTab === "predict" ? "block" : "hidden"
              } ${sideTab === "predict" ? "lg:block" : "lg:hidden"}`}
            >
              <PredictionPanel
                matchId={match.matchId}
                innings={match.currentInnings}
                over={nextOver}
                disabled={predictionDisabled}
                overInProgress={overInProgress}
              />
            </div>

            <div
              className={`${
                activeTab === "predict" ? "block" : "hidden"
              } ${sideTab === "table" ? "lg:block" : "lg:hidden"}`}
            >
              <Leaderboard matchId={match.matchId} />
            </div>

            <div
              className={`${
                activeTab === "chat" ? "block" : "hidden"
              } ${sideTab === "chat" ? "lg:block" : "lg:hidden"}`}
            >
              <ChatPanel matchId={match.matchId} />
            </div>

            <div
              className={`${
                activeTab === "ask" ? "block" : "hidden"
              } ${sideTab === "ask" ? "lg:block" : "lg:hidden"}`}
            >
              <AskMatchPanel matchId={match.matchId} />
            </div>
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
