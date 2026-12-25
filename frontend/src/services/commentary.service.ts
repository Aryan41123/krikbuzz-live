import { apiRequest } from "@/lib/api";

export interface Commentary {
  _id: string;
  matchId: string;
  ballSeq: number;
  text: string;
  provider: string;
  createdAt: string;
}

export const getCommentary = (matchId: string, since = 0) => {
  return apiRequest<{ commentary: Commentary[] }>(
    `/matches/${matchId}/commentary?since=${since}`,
  );
};
