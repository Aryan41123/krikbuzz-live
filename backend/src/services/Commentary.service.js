import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const COOLDOWN_MS = 15 * 60 * 1000;
let rateLimitedUntil = 0;

const buildFallbackCommentary = (ball) => {
  const batter = ball.batsman || ball.batter || "The batter";
  const bowler = ball.bowler || "The bowler";

  if (ball.isWicket) {
    return `OUT! ${bowler} strikes — ${batter} departs (${ball.wicketType || "wicket"})!`;
  }
  if (ball.extraType === "wide") {
    return `Wide ball from ${bowler}, ${ball.totalRuns} extra added to the total.`;
  }
  if (ball.extraType === "noBall") {
    return `No-ball by ${bowler}! Free hit coming up after ${ball.totalRuns} run(s).`;
  }
  if (ball.batterRuns === 6) {
    return `SIX! ${batter} launches ${bowler} high over the ropes!`;
  }
  if (ball.batterRuns === 4) {
    return `FOUR! Crisp boundary by ${batter} off ${bowler}.`;
  }
  if (ball.totalRuns === 0) {
    return `Dot ball — tight line from ${bowler}, ${batter} defends solidly.`;
  }
  return `${batter} works ${bowler} away for ${ball.totalRuns} run${ball.totalRuns === 1 ? "" : "s"}.`;
};

export const generateCommentary = async (ball, matchContext) => {
  const isKeyMoment =
    ball.isWicket || ball.batterRuns === 4 || ball.batterRuns === 6;

  // Save free-tier Gemini quota for key moments, chat moderation, and Ask the Match.
  if (!isKeyMoment && ball.seq % 3 !== 0) {
    return { text: buildFallbackCommentary(ball), provider: "template" };
  }

  if (!process.env.GEMINI_API_KEY || Date.now() < rateLimitedUntil) {
    return { text: buildFallbackCommentary(ball), provider: "template" };
  }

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

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
    });

    return {
      text: response.text?.trim() || buildFallbackCommentary(ball),
      provider: "gemini",
    };
  } catch (error) {
    if (error?.status === 429 || String(error?.message).includes("429")) {
      rateLimitedUntil = Date.now() + COOLDOWN_MS;
      console.warn("Gemini quota reached; using local commentary fallback for 15 minutes.");
    } else {
      console.error("Gemini commentary error:", error.message);
    }
    return { text: buildFallbackCommentary(ball), provider: "template" };
  }
};
