"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import Navbar from "@/components/Navbar";
import MatchCard from "@/components/Matchcard";
import { getMatches, Match } from "@/services/match.services";
import { useAuth } from "@/context/AuthContext";

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [matches, setMatches] = useState<Match[]>([]);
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
      })
      .catch((err) => {
        setError(err.message || "Failed to load matches");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [user, authLoading, router]);

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080f1c] text-white">
        Loading...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#080f1c]">
      <Navbar />

      <section className="mx-auto max-w-7xl px-5 py-10">
        <div>
          <h1 className="text-3xl font-bold text-white">
            Welcome, {user.name}!
          </h1>

          <p className="mt-2 text-gray-400">
            Follow every ball. Experience every moment.
          </p>
        </div>

        <div className="mt-10">
          <h2 className="mb-5 text-xl font-semibold text-white">
            Cricket Matches
          </h2>

          {loading && (
            <p className="text-gray-400">Loading matches...</p>
          )}

          {error && (
            <p className="text-red-400">{error}</p>
          )}

          {!loading && !error && matches.length === 0 && (
            <p className="text-gray-400">
              No matches available right now.
            </p>
          )}

          {!loading && !error && matches.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {matches.map((match) => (
                <MatchCard key={match.matchId} match={match} />
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}