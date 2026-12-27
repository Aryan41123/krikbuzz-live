"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useAuth } from "@/context/AuthContext";
import { createMatchSocket } from "@/lib/socket";

import {
  ChatMessage,
  getChatMessages,
  sendChatMessage,
} from "@/services/chat.service";

export default function ChatPanel({
  matchId,
}: {
  matchId: string;
}) {
  const { user, token } = useAuth();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const listRef = useRef<HTMLDivElement>(null);
  const seenIds = useRef(new Set<string>());

  const addMessage = useCallback((message: ChatMessage) => {
    if (!message?._id) return;

    if (seenIds.current.has(message._id)) return;

    seenIds.current.add(message._id);

    setMessages((previous) => [...previous, message]);
  }, []);

  // Load existing messages.
  useEffect(() => {
    let cancelled = false;

    const loadMessages = async () => {
      try {
        const response = await getChatMessages(matchId);

        if (!cancelled) {
          response.messages.forEach((message) => {
            seenIds.current.add(message._id);
          });

          setMessages(response.messages);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load messages"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadMessages();

    return () => {
      cancelled = true;
    };
  }, [matchId]);

  // Listen for real-time messages.
  useEffect(() => {
    if (loading) return;

    const socket = createMatchSocket();

    socket.on("connect", () => {
      socket.emit(
        "match:join",
        {
          matchId,
          since: 0,
        }
      );
    });

    socket.on("chat:message", (message: ChatMessage) => {
      if (message.matchId === matchId) {
        addMessage(message);
      }
    });

    socket.connect();

    return () => {
      socket.disconnect();
    };
  }, [matchId, loading, addMessage]);

  // Scroll only the chat container to the latest message without moving the page.
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const messageText = text.trim();

    if (!messageText || !token || sending) return;

    setSending(true);
    setError("");

    try {
      const response = await sendChatMessage(
        matchId,
        token,
        messageText
      );

      // Add immediately; the socket event may arrive first.
      addMessage(response.data);

      setText("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Message could not be sent"
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="flex h-[420px] flex-col overflow-hidden rounded-xl border border-white/10 bg-[#111c2d] sm:h-[560px]">
      {/* Header */}
      <div className="border-b border-white/10 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">Fan Chat</h2>
            <p className="mt-1 text-xs text-gray-400">
              Discuss every moment with other fans.
            </p>
          </div>

          <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs text-green-400">
            Live
          </span>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={listRef}
        className="no-scrollbar flex-1 space-y-4 overflow-y-auto p-4"
        aria-live="polite"
        aria-label="Fan chat messages"
      >
        {loading && (
          <p className="text-center text-sm text-gray-400">
            Loading messages...
          </p>
        )}

        {!loading && messages.length === 0 && (
          <p className="pt-10 text-center text-sm text-gray-400">
            No messages yet. Start the conversation!
          </p>
        )}

        {messages.map((message) => {
          const isOwnMessage =
            message.userId === user?._id;

          return (
            <div key={message._id} className="flex flex-col">
              <div
                className={`max-w-[85%] rounded-xl p-3 ${
                  isOwnMessage
                    ? "ml-auto bg-green-500/10"
                    : "mr-auto bg-[#080f1c]"
                }`}
              >
                <p className="text-xs font-semibold text-green-400">
                  {isOwnMessage ? "You" : message.username}
                </p>

                <p className="mt-1 break-words text-sm text-white">
                  {message.text}
                </p>

                <p className="mt-2 text-right text-[10px] text-gray-500">
                  {new Date(message.createdAt).toLocaleTimeString(
                    [],
                    {
                      hour: "2-digit",
                      minute: "2-digit",
                    }
                  )}
                </p>
              </div>
            </div>
          );
        })}


      </div>

      {/* Error */}
      {error && (
        <p role="alert" className="px-4 pb-2 text-xs text-red-400">
          {error}
        </p>
      )}

      {/* Message form */}
      <form
        onSubmit={handleSubmit}
        className="flex gap-2 border-t border-white/10 p-4"
      >
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={500}
          placeholder="Write a message..."
          aria-label="Chat message"
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#080f1c] px-4 py-3 text-sm text-white outline-none focus:border-green-400"
        />

        <button
          type="submit"
          disabled={!text.trim() || sending || !token}
          className="rounded-lg bg-green-500 px-5 font-semibold text-black hover:bg-green-400 disabled:opacity-40"
        >
          {sending ? "..." : "Send"}
        </button>
      </form>

      <div className="px-4 pb-3 text-right text-xs text-gray-500">
        {text.length}/500
      </div>
    </section>
  );
}