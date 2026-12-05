"use client";

import { useEffect, useRef } from "react";
import {
  Send,
  Loader2,
  Sparkles,
  AlertCircle,
  X,
  MessageSquare,
} from "lucide-react";

export interface OpenAiMessage {
  role: "user" | "assistant";
  content: string;
  modelUsed?: string;
}

interface OpenAiChatProps {
  messages: OpenAiMessage[];
  inputText: string;
  loading: boolean;
  error: string | null;
  onInputChange: (value: string) => void;
  onSendMessage: () => Promise<void> | void;
  onDismissError: () => void;
}

export function OpenAiChat({
  messages,
  inputText,
  loading,
  error,
  onInputChange,
  onSendMessage,
  onDismissError,
}: OpenAiChatProps) {
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, loading]);

  const canSend = inputText.trim().length > 0 && !loading;

  const handleGuardedSend = async () => {
    if (!canSend || submittingRef.current) return;
    submittingRef.current = true;
    try {
      await onSendMessage();
    } finally {
      submittingRef.current = false;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleGuardedSend();
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-900 shadow-2xs"
        >
          <div className="flex items-center gap-2">
            <AlertCircle
              className="h-4 w-4 shrink-0 text-red-600"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss error"
            className="rounded-full p-1 text-red-700 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-red-600 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <section
        aria-label="Open AI Conversation"
        className="rounded-2xl border border-[#E2E8F0] bg-white shadow-sm overflow-hidden"
      >
        <div className="border-b border-[#E2E8F0] bg-white px-4 py-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-800">
              Open AI Mode
            </p>
            <h2 className="font-serif text-xl sm:text-2xl text-[#0F172A] leading-snug">
              Ask Anything
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-900">
            <Sparkles className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Unrestricted General Chat
          </span>
        </div>

        {/* Message Log */}
        <div
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          className="max-h-[480px] min-h-[280px] overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#F8FAFB]/60"
        >
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 border border-teal-100 text-teal-800 mb-3">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="font-serif text-xl text-[#0F172A]">
                Start an open conversation
              </p>
              <p className="mt-1 max-w-md text-xs sm:text-sm text-[#475569]">
                Ask any coding, algorithm, math, or general question. Your
                Binary Search Tutor run stays safely preserved in the other tab.
              </p>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={`${msg.role}-${idx}`}
                  className={`flex flex-col animate-fade-slide-up ${
                    isUser ? "items-end" : "items-start"
                  }`}
                >
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] text-[#475569]">
                    <span className="font-semibold text-[#0F172A]">
                      {isUser ? "You" : "Go Binary Open AI"}
                    </span>
                    {!isUser && msg.modelUsed && (
                      <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] text-slate-600">
                        {msg.modelUsed}
                      </span>
                    )}
                  </div>

                  {isUser ? (
                    <div className="max-w-[90%] sm:max-w-[82%] rounded-2xl rounded-tr-sm bg-[#064E59] px-4 py-3 text-sm leading-relaxed text-white shadow-2xs">
                      <p className="whitespace-pre-wrap break-words">
                        {msg.content}
                      </p>
                    </div>
                  ) : (
                    <div className="max-w-[92%] sm:max-w-[85%] rounded-2xl rounded-tl-sm border border-[#E2E8F0] bg-white px-4 py-3 text-sm leading-relaxed text-[#0F172A] shadow-2xs">
                      <p className="whitespace-pre-wrap break-words">
                        {msg.content}
                      </p>
                    </div>
                  )}
                </div>
              );
            })
          )}

          {loading && (
            <div className="flex flex-col items-start animate-fade-slide-up">
              <div className="mb-1 text-[11px] font-semibold text-[#0F172A]">
                Go Binary Open AI
              </div>
              <div className="inline-flex items-center gap-2.5 rounded-2xl rounded-tl-sm border border-[#E2E8F0] bg-white px-4 py-3 text-xs font-medium text-[#475569] shadow-2xs">
                <span className="inline-flex items-center gap-1" aria-hidden="true">
                  <span className="h-1.5 w-1.5 rounded-full bg-teal-700 animate-thinking-dot" />
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-teal-700 animate-thinking-dot"
                    style={{ animationDelay: "160ms" }}
                  />
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-teal-700 animate-thinking-dot"
                    style={{ animationDelay: "320ms" }}
                  />
                </span>
                <span>Thinking...</span>
              </div>
            </div>
          )}

          <div ref={feedEndRef} />
        </div>

        {/* Composer */}
        <div className="border-t border-[#E2E8F0] bg-white p-4 sm:p-5">
          <label
            htmlFor="open-ai-input"
            className="block text-xs font-semibold text-[#0F172A] mb-1.5"
          >
            Your Question
          </label>
          <textarea
            id="open-ai-input"
            rows={3}
            maxLength={2000}
            disabled={loading}
            value={inputText}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything — algorithms, code explanations, math, or study questions..."
            className="w-full resize-y rounded-xl border border-[#E2E8F0] bg-[#F8FAFB] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:cursor-not-allowed disabled:opacity-60"
          />

          <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 text-xs text-[#475569]">
              <span className="font-mono">{inputText.length} / 2000</span>
              <span className="hidden sm:inline">
                Press{" "}
                <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px]">
                  Enter
                </kbd>{" "}
                to send ·{" "}
                <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px]">
                  Shift+Enter
                </kbd>{" "}
                for newline
              </span>
            </div>

            <button
              type="button"
              onClick={() => void handleGuardedSend()}
              disabled={!canSend}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#064E59] px-5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#03232A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Send
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
