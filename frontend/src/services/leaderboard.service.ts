import { apiRequest } from "@/lib/api";

export interface LeaderboardEntry {
  userId: string;
  name: string;
  points: number;
  correctPredictions: number;
  totalPredictions: number;
  rank: number;
}

interface RawLeaderboardEntry {
  userId: string;
  name: string;
  totalPoints?: number;
  points?: number;
  correctPredictions: number;
  predictionsCount?: number;
  totalPredictions?: number;
  rank: number;
}

export const getLeaderboard = async (matchId: string) => {
  const response = await apiRequest<{ leaderboard: RawLeaderboardEntry[] }>(
    `/matches/${matchId}/leaderboard`
  );

  return {
    leaderboard: response.leaderboard.map((entry) => ({
      userId: entry.userId,
      name: entry.name,
      points: entry.totalPoints ?? entry.points ?? 0,
      correctPredictions: entry.correctPredictions ?? 0,
      totalPredictions: entry.predictionsCount ?? entry.totalPredictions ?? 0,
      rank: entry.rank,
    })),
  };
};
