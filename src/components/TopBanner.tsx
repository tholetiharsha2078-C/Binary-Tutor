"use client";

import { RotateCcw, Sparkles, AlertTriangle } from "lucide-react";

interface TopBannerProps {
  turnCount: number;
  hintsGiven: number;
  clarificationUsed: boolean;
  isFallback: boolean;
  modelUsed: string | null;
  loading: boolean;
  onStartNewRun: () => void;
}

export function TopBanner({
  turnCount,
  hintsGiven,
  clarificationUsed,
  isFallback,
  modelUsed,
  loading,
  onStartNewRun,
}: TopBannerProps) {
  return (
    <header className="pathwise-teal-surface text-white border-b border-teal-900/40 shadow-sm">
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          {/* Brand & Title */}
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-teal-300/25 bg-white/10 backdrop-blur-sm"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 text-teal-300"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 12h16" />
                <path d="M12 4v16" />
                <circle cx="12" cy="12" r="3" fill="#FACC15" stroke="none" />
              </svg>
            </div>
            <div>
              <h1 className="font-serif text-2xl sm:text-3xl tracking-tight leading-none text-white">
                Teach, Don&apos;t Tell
              </h1>
              <p className="mt-1 text-xs sm:text-sm font-medium text-teal-100/80">
                Binary Search AI Companion
              </p>
            </div>
          </div>

          {/* Status Pills & New Run CTA */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-teal-50 backdrop-blur-sm">
              Turn <span className="ml-1 font-mono font-semibold">{turnCount} / 3</span>
            </span>

            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-teal-50 backdrop-blur-sm">
              Hints: <span className="ml-1 font-mono font-semibold">{hintsGiven} / 2</span>
            </span>

            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-teal-50 backdrop-blur-sm">
              Clarification:{" "}
              <span className="ml-1 font-semibold">
                {clarificationUsed ? "Used" : "Ready"}
              </span>
            </span>

            {isFallback ? (
              <span
                title="AI providers temporarily unavailable; using rule-based tutoring."
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-400/20 px-3 py-1 text-xs font-semibold text-amber-200 backdrop-blur-sm"
              >
                <AlertTriangle className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                Fallback Mode
              </span>
            ) : (
              <span
                title={modelUsed ? `Active model: ${modelUsed}` : "Live AI tutor ready"}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/40 bg-emerald-400/15 px-3 py-1 text-xs font-semibold text-emerald-200 backdrop-blur-sm"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                Live AI
              </span>
            )}

            <button
              type="button"
              onClick={onStartNewRun}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#03232A] shadow-sm transition hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:opacity-60 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Start New Run
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
