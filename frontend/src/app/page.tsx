"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

export default function HomePage() {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen bg-[#080f1c] text-white">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#080f1c]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-8 sm:py-5">
          <Link href="/" className="text-2xl font-bold tracking-tight">
            <span>Krik</span>
            <span className="text-green-400">buzz</span>
          </Link>

          <div className="flex items-center gap-3 text-sm sm:gap-5">
            {!loading && user ? (
              <Link
                href="/dashboard"
                className="rounded-lg bg-green-500 px-4 py-2 font-semibold text-black transition hover:bg-green-400"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="font-medium text-gray-300 transition hover:text-white"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="rounded-lg bg-green-500 px-4 py-2 font-semibold text-black transition hover:bg-green-400"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-8 sm:pt-24">
        <div className="max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-green-400/20 bg-green-500/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-green-400">
            <span className="h-2 w-2 rounded-full bg-green-400" />
            Live Cricket Match Centre
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
            Every ball. Every call.{" "}
            <span className="text-green-400">In real time.</span>
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-gray-400 sm:text-lg">
            Follow live ball-by-ball cricket updates with WebSocket replay,
            predict over runs to climb the leaderboard, chat with fans under AI
            moderation, and ask grounded match questions.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <Link
              href={user ? "/dashboard" : "/signup"}
              className="inline-flex items-center justify-center rounded-lg bg-green-500 px-6 py-3.5 text-base font-bold text-black transition hover:bg-green-400"
            >
              {user ? "Open Match Dashboard" : "Create Free Account"}
            </Link>

            {!user && (
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-lg border border-white/15 bg-[#111c2d] px-6 py-3.5 text-base font-semibold text-white transition hover:border-white/30"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>

        {/* Feature Cards */}
        <section className="mt-16 grid gap-5 sm:mt-24 md:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#111c2d] p-6">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-green-400">
              01 · Real-Time Engine
            </div>
            <h2 className="text-lg font-bold text-white">
              Live Scoreboard &amp; Replay
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-400">
              Instant Socket.IO delivery streaming with sequence numbers so you
              never miss a ball even after a connection drop.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111c2d] p-6">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-green-400">
              02 · Predictions
            </div>
            <h2 className="text-lg font-bold text-white">
              Over Calls &amp; Leaderboard
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-400">
              Predict runs before each over starts, lock automatically on the
              first ball, and earn points on the live standings.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#111c2d] p-6">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-green-400">
              03 · Gemini AI
            </div>
            <h2 className="text-lg font-bold text-white">
              Commentary, Chat &amp; Q&amp;A
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-400">
              Enjoy AI ball-by-ball commentary, moderated fan chat, and
              database-grounded answers via Ask the Match.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
