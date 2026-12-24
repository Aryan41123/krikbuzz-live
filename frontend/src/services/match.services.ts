import { apiRequest } from "@/lib/api";

export interface Innings {
  runs: number;
  wickets: number;
  legalBalls: number;
  extras: number;
  isComplete: boolean;
  runRate?: number;
}

export interface Match {
  _id: string;
  matchId: string;
  teamA: string;
  teamB: string;
  status: "live" | "upcoming" | "completed";
  currentInnings: number;
  innings: Innings[];
  oversLimit: number;
}

export const getMatches = () => {
  return apiRequest<{ matches: Match[] }>("/matches");
};
