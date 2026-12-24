import { apiRequest } from "@/lib/api";

export interface Team {
  _id: string;
  name: string;
  shortName: string;
}

export interface Innings {
  number: number;
  battingTeamIndex: number;
  bowlingTeamIndex: number;
  runs: number;
  wickets: number;
  legalBalls: number;   
  extras: number;
  isComplete: boolean;
  overs: string;
  runRate: string;
}

export interface Match {
  matchId: string;
  teams: Team[];
  status: "live" | "upcoming" | "completed";
  currentInnings: number;
  innings: Innings[];
  oversLimit: number;
}

export const getMatches = () => {
  return apiRequest<{ matches: Match[] }>("/matches");
};
