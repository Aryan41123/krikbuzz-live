import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

export const generateCommentary = async (ball, matchContext) => {
  const prompt = `
You are a professional cricket commentator.

Generate ONE exciting, natural cricket commentary sentence.

Match context:
${JSON.stringify(matchContext)}

Delivery details:
- Batter: ${ball.batsman || ball.batter || "Batter"}
- Bowler: ${ball.bowler}
- Batter runs: ${ball.batterRuns}
- Extra type: ${ball.extraType}
- Extra runs: ${ball.extraRuns}
- Total runs: ${ball.totalRuns}
- Wicket: ${ball.isWicket}
- Wicket type: ${ball.wicketType || "None"}

Rules:
1. Keep commentary under 25 words.
2. Be engaging and natural.
3. Mention a boundary or wicket when applicable.
4. Never invent player actions or match facts.
5. Return only the commentary sentence.
`;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
  });

  return response.text?.trim() || "The delivery is complete.";
};