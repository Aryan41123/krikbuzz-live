"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  PredictionBucket,
  submitPrediction,
} from "@/services/prediction.service";

interface Props {
  matchId: string;
  innings: number;
  over: number;
  disabled?: boolean;
  overInProgress?: boolean;
}

const options: {
  value: PredictionBucket;
  label: string;
  description: string;
}[] = [
  {
    value: "0-5",
    label: "0–5 Runs",
    description: "Low scoring over",
  },
  {
    value: "6-10",
    label: "6–10 Runs",
    description: "Moderate scoring over",
  },
  {
    value: "11+",
    label: "11+ Runs",
    description: "High scoring over",
  },
];

export default function PredictionPanel({
  matchId,
  innings,
  over,
  disabled = false,
  overInProgress = false,
}: Props) {
  const { token } = useAuth();

  const [selected, setSelected] = useState<PredictionBucket | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    setSelected(null);
    setSubmitted(false);
    setError("");
    setSuccess("");
  }, [matchId, innings, over]);

  const handleSubmit = async () => {
    if (!selected || !token) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await submitPrediction(matchId, token, {
        innings,
        over,
        bucket: selected,
      });

      setSubmitted(true);
      setSuccess(response.message || "Prediction submitted!");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Prediction failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-[#111c2d] p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Predict This Over</h2>
        <span className="text-xs text-gray-400">
          Over {over}
        </span>
      </div>

      <p className="mt-2 text-sm text-gray-400">
        How many runs will be scored in this over?
      </p>

      <div className="mt-5 grid grid-cols-3 gap-3">
        {options.map((option) => (
          <button
            key={option.value}
            disabled={disabled || submitted || loading}
            onClick={() => setSelected(option.value)}
            className={`rounded-xl border p-3 text-center transition ${
              selected === option.value
                ? "border-green-400 bg-green-400/10"
                : "border-white/10 bg-[#080f1c] hover:border-white/30"
            } disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <span className="block text-sm font-bold">
              {option.label}
            </span>
            <span className="mt-1 hidden text-xs text-gray-400 sm:block">
              {option.description}
            </span>
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-4 text-sm text-red-400">{error}</p>
      )}

      {success && (
        <p className="mt-4 text-sm text-green-400">{success}</p>
      )}

      <button
        onClick={handleSubmit}
        disabled={!selected || disabled || submitted || loading}
        className="mt-5 w-full rounded-lg bg-green-500 py-3 font-semibold text-black transition hover:bg-green-400 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {loading
          ? "Submitting..."
          : submitted
            ? "Prediction Locked"
            : overInProgress
              ? `Over ${over} In Progress`
              : disabled
                ? "Prediction Unavailable"
                : "Submit Prediction"}
      </button>

      {overInProgress && !submitted && (
        <p className="mt-2 text-center text-xs text-amber-400">
          Predictions lock once an over starts. Next window opens at Over{" "}
          {over + 1}.
        </p>
      )}

      <p className="mt-3 text-center text-xs text-gray-500">
        Exact prediction: 10 points · Adjacent: 3 points
      </p>
    </section>
  );
}