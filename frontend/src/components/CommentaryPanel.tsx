"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createMatchSocket } from "@/lib/socket";
import {
  Commentary,
  getCommentary,
} from "@/services/commentary.service";

interface CommentaryPanelProps {
  matchId: string;
}

export default function CommentaryPanel({
  matchId,
}: CommentaryPanelProps) {
  const [commentary, setCommentary] = useState<Commentary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const listRef = useRef<HTMLDivElement>(null);
  const seenSequences = useRef(new Set<number>());

  const addCommentary = useCallback((item: Commentary) => {
    if (seenSequences.current.has(item.ballSeq)) {
      return;
    }

    seenSequences.current.add(item.ballSeq);

    setCommentary((previous) =>
      [...previous, item].sort((a, b) => b.ballSeq - a.ballSeq)
    );
  }, []);

  // Load historical commentary
  useEffect(() => {
    let active = true;

    const loadCommentary = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getCommentary(matchId, 0);

        if (!active) return;

        response.commentary.forEach((item) => {
          addCommentary(item);
        });
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load commentary."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadCommentary();

    return () => {
      active = false;
    };
  }, [matchId, addCommentary]);

  // Subscribe to live commentary
  useEffect(() => {
    const socket = createMatchSocket();

    socket.connect();

    socket.emit("match:join", {
      matchId,
      since: 0,
    });

    const handleCommentary = (
      item: Commentary & {
        type?: string;
      }
    ) => {
      if (item.matchId !== matchId) return;

      addCommentary(item);
    };

    socket.on("commentary", handleCommentary);

    return () => {
      socket.off("commentary", handleCommentary);
      socket.disconnect();
    };
  }, [matchId, addCommentary]);

  // Keep the inner scroll container at the top (newest first) without moving the page.
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  }, [commentary]);

  return (
    <section className="rounded-xl border border-white/10 bg-[#111c2d] p-6">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">AI Commentary</h2>
          <p className="mt-1 text-xs text-gray-400">
            Live AI-generated ball-by-ball insights
          </p>
        </div>

        <span className="rounded-full bg-green-500/15 px-3 py-1 text-xs font-semibold text-green-400">
          LIVE
        </span>
      </div>

      <div
        ref={listRef}
        className="no-scrollbar max-h-[400px] space-y-3 overflow-y-auto pr-1"
      >
        {loading && (
          <p className="text-sm text-gray-400">Loading commentary...</p>
        )}

        {error && <p className="text-sm text-red-400">{error}</p>}

        {!loading && commentary.length === 0 && !error && (
          <p className="py-6 text-center text-sm text-gray-400">
            Waiting for AI commentary...
          </p>
        )}

        {commentary.map((item, index) => (
          <div
            key={item.ballSeq}
            className={
              index < commentary.length - 1
                ? "border-b border-white/10 pb-3"
                : ""
            }
          >
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs font-semibold text-green-400">
                Ball #{item.ballSeq}
              </span>

              {item.createdAt && !Number.isNaN(Date.parse(item.createdAt)) && (
                <span className="text-xs text-gray-500">
                  {new Date(item.createdAt).toLocaleTimeString()}
                </span>
              )}
            </div>

            <p className="text-sm leading-relaxed text-gray-200">
              {item.text}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
