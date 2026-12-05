"use client";

import { ArrowRight, Award, Compass } from "lucide-react";
import type { UnderstandingLabel } from "@/lib/types";

interface SummaryCardProps {
  outcome: UnderstandingLabel;
  summaryReason?: string;
  nextStep?: string;
  loading: boolean;
  onStartNewRun: () => void;
}

const OUTCOME_STYLE: Record<UnderstandingLabel, string> = {
  "Demonstrated Understanding":
    "border-emerald-300/60 bg-emerald-400/20 text-emerald-100",
  Developing: "border-amber-300/60 bg-amber-400/20 text-amber-100",
  "Getting Started": "border-teal-200/40 bg-white/15 text-teal-50",
};

export function SummaryCard({
  outcome,
  summaryReason,
  nextStep,
  loading,
  onStartNewRun,
}: SummaryCardProps) {
  return (
    <section
      aria-label="Session Summary"
      className="pathwise-teal-surface rounded-3xl p-5 sm:p-7 text-white shadow-md border border-teal-900/40"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-200/90">
            Session Complete
          </p>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl text-white">
            Your Learning Summary
          </h2>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold backdrop-blur-sm ${OUTCOME_STYLE[outcome]}`}
        >
          <Award className="h-3.5 w-3.5" aria-hidden="true" />
          {outcome}
        </span>
      </div>

      {summaryReason && (
        <p className="mt-4 text-sm leading-relaxed text-teal-50/95">
          {summaryReason}
        </p>
      )}

      {nextStep && (
        <div className="mt-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-200">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            Recommended Next Step
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-white">
            {nextStep}
          </p>
        </div>
      )}

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onStartNewRun}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#03232A] shadow-sm transition hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 disabled:opacity-60 cursor-pointer"
        >
          Start New Run
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
