"use client";

import { FormEvent, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { askMatchQuestion } from "@/services/ask.service";

interface AskMatchPanelProps {
  matchId: string;
}

interface Conversation {
  question: string;
  answer: string;
}

const suggestions = [
  "What is the current match situation?",
  "What happened in the last few balls?",
  "Who is the top scorer?",
  "What is the current run rate?",
];

export default function AskMatchPanel({
  matchId,
}: AskMatchPanelProps) {
  const { token } = useAuth();

  const [question, setQuestion] = useState("");
  const [conversation, setConversation] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleAsk = async (e?: FormEvent<HTMLFormElement>) => {
    e?.preventDefault();

    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || trimmedQuestion.length < 3) {
      setError("Please enter at least 3 characters.");
      return;
    }

    if (trimmedQuestion.length > 300) {
      setError("Question cannot exceed 300 characters.");
      return;
    }

    if (!token) {
      setError("Please log in to ask a question.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await askMatchQuestion(
        matchId,
        token,
        trimmedQuestion
      );

      setConversation((previous) => [
        ...previous,
        {
          question: trimmedQuestion,
          answer: response.answer,
        },
      ]);

      setQuestion("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to get an answer. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900 p-5">
      <div className="mb-5">
        <div className="flex items-center gap-2">
          <span className="text-xl">✦</span>
          <h2 className="text-xl font-bold text-white">
            Ask the Match
          </h2>
        </div>

        <p className="mt-1 text-sm text-slate-400">
          Ask questions about the match and get AI-powered answers.
        </p>
      </div>

      {conversation.length === 0 && (
        <div className="mb-5">
          <p className="mb-3 text-sm text-slate-400">
            Try asking:
          </p>

          <div className="flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => setQuestion(suggestion)}
                className="rounded-full border border-white/10 px-3 py-2 text-left text-xs text-slate-300 transition hover:border-green-500 hover:text-green-400"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mb-5 max-h-96 space-y-4 overflow-y-auto">
        {conversation.map((item, index) => (
          <div key={index} className="space-y-3">
            <div className="ml-auto max-w-[90%] rounded-xl bg-green-600/20 p-3">
              <p className="mb-1 text-xs font-semibold text-green-400">
                You
              </p>
              <p className="text-sm text-white">
                {item.question}
              </p>
            </div>

            <div className="max-w-[95%] rounded-xl bg-slate-800 p-3">
              <p className="mb-1 text-xs font-semibold text-green-400">
                Krikbuzz AI
              </p>
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-200">
                {item.answer}
              </p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="rounded-xl bg-slate-800 p-3 text-sm text-slate-400">
            Krikbuzz AI is analyzing the match...
          </div>
        )}
      </div>

      {error && (
        <p className="mb-3 text-sm text-red-400">
          {error}
        </p>
      )}

      <form onSubmit={handleAsk} className="flex gap-2">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask something about this match..."
          maxLength={300}
          disabled={loading}
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-green-500"
        />

        <button
          type="submit"
          disabled={loading || question.trim().length < 3}
          className="rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "..." : "Ask"}
        </button>
      </form>

      <p className="mt-2 text-xs text-slate-500">
        Answers are based on available match data.
      </p>
    </section>
  );
}