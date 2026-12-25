import { apiRequest } from "@/lib/api";

export interface AskResponse {
  answer: string;
}

export const askMatchQuestion = (
  matchId: string,
  token: string,
  question: string,
) => {
  return apiRequest<AskResponse>(`/matches/${matchId}/ask`, {
    method: "POST",
    token,
    body: JSON.stringify({ question }),
  });
};
