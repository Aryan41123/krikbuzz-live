import { apiRequest } from "@/lib/api";
import { Ball } from "@/types/cricket";

export const getMatchBalls = (matchId: string, since = 0) => {
  return apiRequest<{ balls: Ball[] }>(
    `/matches/${matchId}/balls?since=${since}`,
  );
};
