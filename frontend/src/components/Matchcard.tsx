import Link from "next/link";
import { Match } from "@/services/match.services";

export default function MatchCard({ match }: { match: Match }) {
  const innings =
    match.innings.find((item) => item.number === match.currentInnings) ??
    match.innings[match.currentInnings - 1];

  const teamA = match.teams[0]?.name ?? "Team A";
  const teamB = match.teams[1]?.name ?? "Team B";
  const overs =
    innings?.overs ??
    (innings
      ? `${Math.floor(innings.legalBalls / 6)}.${innings.legalBalls % 6}`
      : "0.0");

  return (
    <div className="rounded-xl border border-white/10 bg-[#111c2d] p-5 transition hover:border-green-400/40">
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wider text-gray-400">
          {teamA} vs {teamB}
        </span>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            match.status === "live"
              ? "bg-red-500/10 text-red-400"
              : "bg-gray-500/10 text-gray-400"
          }`}
        >
          {match.status}
        </span>
      </div>

      <div className="mt-6">
        <h2 className="text-xl font-bold text-white">
          {teamA} vs {teamB}
        </h2>

        {innings && (
          <div className="mt-3">
            <p className="text-3xl font-bold text-green-400">
              {innings.runs}/{innings.wickets}
            </p>

            <p className="mt-1 text-sm text-gray-400">
              Overs: {overs} / {match.oversLimit}
            </p>

            {innings.runRate !== undefined && (
              <p className="text-sm text-gray-400">
                Run Rate: {innings.runRate}
              </p>
            )}
          </div>
        )}
      </div>

      <Link
        href={`/matches/${match.matchId}`}
        className="mt-6 block rounded-lg bg-green-500 py-3 text-center font-semibold text-black hover:bg-green-400"
      >
        View Match
      </Link>
    </div>
  );
}