"use client";

import { useEffect, useRef } from "react";
import {
  Send,
  Eye,
  Loader2,
  AlertTriangle,
  MessageSquare,
  HelpCircle,
  CheckCircle2,
  Compass,
  Lightbulb,
  Sparkles,
} from "lucide-react";
import type { ChatMessage, TutorAction } from "@/lib/types";

interface TutorChatProps {
  history: ChatMessage[];
  status: "IN_PROGRESS" | "COMPLETED";
  sessionToken: string | null;
  loading: boolean;
  isFallback: boolean;
  inputText: string;
  onInputChange: (value: string) => void;
  onSubmitAttempt: () => Promise<void> | void;
  onShowSolution: () => Promise<void> | void;
}

const ACTION_BADGE_MAP: Record<
  TutorAction,
  { label: string; className: string }
> = {
  COMPLETE_SOLVED: {
    label: "Solved",
    className: "border-emerald-200 bg-emerald-50 text-[#047857]",
  },
  CLARIFY: {
    label: "Clarification",
    className: "border-sky-200 bg-sky-50 text-sky-800",
  },
  HINT_1: {
    label: "Hint 1",
    className: "border-rose-200 bg-[#FFF1F2] text-[#BE123C]",
  },
  HINT_2: {
    label: "Hint 2",
    className: "border-amber-200 bg-amber-50 text-amber-900",
  },
  REDIRECT: {
    label: "Redirect",
    className: "border-slate-200 bg-slate-100 text-slate-700",
  },
  REVEAL_SOLUTION: {
    label: "Solution Revealed",
    className: "border-teal-200 bg-teal-50 text-teal-900",
  },
};

function getTutorCardMeta(action?: TutorAction): {
  header: string;
  cardClass: string;
  headerClass: string;
  accentBarClass?: string;
  icon: "solved" | "clarify" | "hint" | "redirect" | "reveal";
  entranceClass: string;
} {
  switch (action) {
    case "HINT_1":
      return {
        header: "Not quite yet · Hint 1",
        cardClass: "bg-white border border-[#E2E8F0] pl-5 relative overflow-hidden",
        headerClass: "text-[#BE123C]",
        accentBarClass: "bg-gradient-to-b from-[#BE123C] to-[#D97706]",
        icon: "hint",
        entranceClass: "animate-subtle-shake",
      };
    case "HINT_2":
      return {
        header: "Getting closer · Hint 2",
        cardClass: "bg-white border border-[#E2E8F0] pl-5 relative overflow-hidden",
        headerClass: "text-[#D97706]",
        accentBarClass: "bg-gradient-to-b from-[#BE123C] to-[#D97706]",
        icon: "hint",
        entranceClass: "animate-subtle-shake",
      };
    case "CLARIFY":
      return {
        header: "Tutor is asking a clarifying question",
        cardClass:
          "bg-sky-50/45 border border-sky-200 border-l-4 border-l-sky-500",
        headerClass: "text-sky-900",
        icon: "clarify",
        entranceClass: "animate-fade-slide-up",
      };
    case "COMPLETE_SOLVED":
      return {
        header: "Trace Verified",
        cardClass:
          "bg-emerald-50/35 border border-emerald-200 border-l-4 border-l-[#047857]",
        headerClass: "text-[#047857]",
        icon: "solved",
        entranceClass: "animate-fade-slide-up",
      };
    case "REVEAL_SOLUTION":
      return {
        header: "Worked Walkthrough Ready",
        cardClass:
          "bg-amber-50/35 border border-teal-200 border-l-4 border-l-[#064E59]",
        headerClass: "text-[#064E59]",
        icon: "reveal",
        entranceClass: "animate-fade-slide-up",
      };
    case "REDIRECT":
    default:
      return {
        header: "Stay on track",
        cardClass: "bg-slate-50/90 border border-[#E2E8F0]",
        headerClass: "text-[#475569]",
        icon: "redirect",
        entranceClass: "animate-fade-slide-up",
      };
  }
}

function TutorCardIcon({
  kind,
}: {
  kind: "solved" | "clarify" | "hint" | "redirect" | "reveal";
}) {
  switch (kind) {
    case "solved":
      return (
        <CheckCircle2
          className="h-3.5 w-3.5 shrink-0 text-[#047857]"
          aria-hidden="true"
        />
      );
    case "clarify":
      return (
        <HelpCircle
          className="h-3.5 w-3.5 shrink-0 text-sky-600"
          aria-hidden="true"
        />
      );
    case "hint":
      return (
        <Lightbulb
          className="h-3.5 w-3.5 shrink-0 text-[#D97706]"
          aria-hidden="true"
        />
      );
    case "reveal":
      return (
        <Sparkles
          className="h-3.5 w-3.5 shrink-0 text-[#064E59]"
          aria-hidden="true"
        />
      );
    case "redirect":
    default:
      return (
        <Compass
          className="h-3.5 w-3.5 shrink-0 text-[#475569]"
          aria-hidden="true"
        />
      );
  }
}

export function TutorChat({
  history,
  status,
  sessionToken,
  loading,
  isFallback,
  inputText,
  onInputChange,
  onSubmitAttempt,
  onShowSolution,
}: TutorChatProps) {
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [history.length, loading]);

  const isDisabled = !sessionToken || loading || status === "COMPLETED";

  const handleGuardedSubmit = async () => {
    if (isDisabled || submittingRef.current) return;
    submittingRef.current = true;
    try {
      await onSubmitAttempt();
    } finally {
      submittingRef.current = false;
    }
  };

  const handleGuardedShowSolution = async () => {
    if (isDisabled || submittingRef.current) return;
    submittingRef.current = true;
    try {
      await onShowSolution();
    } finally {
      submittingRef.current = false;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleGuardedSubmit();
    }
  };

  return (
    <section
      aria-label="Tutoring Conversation"
      className="rounded-2xl border border-[#E2E8F0] bg-white shadow-sm overflow-hidden"
    >
      {/* Fallback Mode Banner */}
      {isFallback && (
        <div
          role="status"
          className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900"
        >
          <AlertTriangle
            className="h-4 w-4 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <span>
            Fallback Mode — AI providers temporarily unavailable; using
            rule-based tutoring.
          </span>
        </div>
      )}

      {/* Accessible Message Feed */}
      <div
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        className="max-h-[440px] min-h-[220px] overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#F8FAFB]/60"
      >
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 border border-teal-100 text-teal-800 mb-3">
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="font-serif text-xl text-[#0F172A]">
              Walk me through your trace
            </p>
            <p className="mt-1 max-w-md text-xs sm:text-sm text-[#475569]">
              Explain how Binary Search finds{" "}
              <span className="font-mono font-semibold text-[#0F172A]">31</span>{" "}
              in the sorted array. Include your initial bounds, midpoint checks,
              boundary updates, final index, and inspection count.
            </p>
          </div>
        ) : (
          history.map((msg, idx) => {
            const isLearner = msg.role === "learner";
            const badge = msg.action ? ACTION_BADGE_MAP[msg.action] : null;
            const tutorMeta = !isLearner ? getTutorCardMeta(msg.action) : null;

            return (
              <div
                key={`${msg.turn}-${msg.role}-${idx}`}
                className={`flex flex-col ${
                  isLearner ? "items-end animate-fade-slide-up" : "items-start"
                }`}
              >
                <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#475569]">
                  <span className="font-semibold text-[#0F172A]">
                    {isLearner ? "You" : "Go Binary Tutor"}
                  </span>
                  <span>· Turn {msg.turn}</span>
                  {!isLearner && badge && (
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  )}
                  {!isLearner && msg.isFallback && (
                    <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                      Fallback Mode
                    </span>
                  )}
                </div>

                {isLearner ? (
                  <div className="max-w-[90%] sm:max-w-[82%] rounded-2xl rounded-tr-sm bg-[#064E59] px-4 py-3 text-sm leading-relaxed text-white shadow-2xs">
                    {!msg.content.trim() ? (
                      <span className="italic text-teal-100/80">
                        (Empty submission)
                      </span>
                    ) : (
                      <p className="whitespace-pre-wrap break-words">
                        {msg.content}
                      </p>
                    )}
                  </div>
                ) : (
                  <div
                    className={`max-w-[92%] sm:max-w-[85%] rounded-2xl rounded-tl-sm px-4 py-3 text-sm leading-relaxed text-[#0F172A] shadow-2xs ${
                      tutorMeta?.cardClass ?? "bg-white border border-[#E2E8F0]"
                    } ${tutorMeta?.entranceClass ?? "animate-fade-slide-up"}`}
                  >
                    {tutorMeta?.accentBarClass && (
                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-0 left-0 w-1 ${tutorMeta.accentBarClass}`}
                      />
                    )}

                    {tutorMeta && (
                      <div
                        className={`mb-1.5 flex items-center gap-1.5 text-xs font-semibold ${tutorMeta.headerClass}`}
                      >
                        <TutorCardIcon kind={tutorMeta.icon} />
                        <span>{tutorMeta.header}</span>
                      </div>
                    )}

                    <p className="whitespace-pre-wrap break-words text-[#0F172A]">
                      {msg.content}
                    </p>
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* Polished 3-dot animated thinking indicator inside a Tutor bubble */}
        {loading && (
          <div className="flex flex-col items-start animate-fade-slide-up">
            <div className="mb-1 text-[11px] font-semibold text-[#0F172A]">
              Go Binary Tutor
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
              <span>Go Binary Tutor is reviewing your trace...</span>
            </div>
          </div>
        )}

        <div ref={feedEndRef} />
      </div>

      {/* Composer Area */}
      <div className="border-t border-[#E2E8F0] bg-white p-4 sm:p-5">
        <label
          htmlFor="tutor-attempt-input"
          className="block text-xs font-semibold text-[#0F172A] mb-1.5"
        >
          Your Binary Search Trace
        </label>

        <textarea
          id="tutor-attempt-input"
          rows={3}
          maxLength={2000}
          disabled={isDisabled}
          value={inputText}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            status === "COMPLETED"
              ? "This run is complete. See the summary below or click Start New Run."
              : "e.g., Start with low=0, high=8. First mid=4 (value 23). Since 31 > 23, set low=5..."
          }
          className="w-full resize-y rounded-xl border border-[#E2E8F0] bg-[#F8FAFB] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:cursor-not-allowed disabled:opacity-60"
        />

        <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between sm:justify-start gap-3 text-xs text-[#475569]">
            <span className="font-mono">{inputText.length} / 2000</span>
            {status === "COMPLETED" ? (
              <span className="text-teal-800 font-medium">
                Run complete — review your summary below.
              </span>
            ) : (
              <span className="hidden sm:inline">
                Press{" "}
                <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px]">
                  Enter
                </kbd>{" "}
                to submit ·{" "}
                <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[10px]">
                  Shift+Enter
                </kbd>{" "}
                for newline
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleGuardedShowSolution()}
              disabled={isDisabled}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5 text-[#475569]" aria-hidden="true" />
              Show Solution
            </button>

            <button
              type="button"
              onClick={() => void handleGuardedSubmit()}
              disabled={isDisabled}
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
              Submit Attempt
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
