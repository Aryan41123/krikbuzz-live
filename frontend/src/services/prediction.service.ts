import { apiRequest } from "@/lib/api";

export type PredictionBucket = "0-5" | "6-10" | "11+";

export interface Prediction {
  _id: string;
  matchId: string;
  userId: string;
  innings: number;
  over: number;
  bucket: PredictionBucket;
  points: number;
  evaluated: boolean;
  createdAt: string;
}

export const submitPrediction = (
  matchId: string,
  token: string,
  payload: {
    innings: number;
    over: number;
    bucket: PredictionBucket;
  },
) => {
  return apiRequest<{ message: string; data: Prediction }>(
    `/matches/${matchId}/predictions`,
    {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    },
  );
};
