import { apiRequest } from "@/lib/api";

export interface ChatMessage {
  _id: string;
  matchId: string;
  userId: string;
  username: string;
  text: string;
  createdAt: string;
}

export const getChatMessages = (matchId: string) => {
  return apiRequest<{ messages: ChatMessage[] }>(`/matches/${matchId}/chat`);
};

export const sendChatMessage = (
  matchId: string,
  token: string,
  text: string,
) => {
  return apiRequest<{
    message: string;
    data: ChatMessage;
  }>(`/matches/${matchId}/chat`, {
    method: "POST",
    token,
    body: JSON.stringify({ text }),
  });
};
