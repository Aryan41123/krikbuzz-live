import { apiRequest } from "@/lib/api";

export interface LeaderboardEntry {
  userId: string;
  name: string;
  points: number;
  correctPredictions: number;
  totalPredictions: number;
  rank: number;
}

export const getLeaderboard = (matchId: string) => {
  return apiRequest<{ leaderboard: LeaderboardEntry[] }>(
    `/matches/${matchId}/leaderboard`,
  );
};
