"use client";

import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  BookOpen,
  CheckSquare,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Target,
} from "lucide-react";
import type { Checkpoints } from "@/lib/types";

const PRACTICE_ARRAY = [3, 8, 12, 17, 23, 31, 38, 42, 56];
const TARGET_VALUE = 31;

const CHECKLIST_ITEMS: { key: keyof Checkpoints; label: string }[] = [
  { key: "initial_bounds", label: "Initial values of low and high" },
  {
    key: "mid_sequence",
    label: "Sequence of middle indices and values checked",
  },
  {
    key: "boundary_updates",
    label: "How low or high updates after each comparison",
  },
  { key: "final_index", label: "Final index where 31 is found" },
  {
    key: "elements_inspected",
    label: "Total number of middle elements inspected",
  },
];

const COMMON_MISTAKES = [
  {
    title: "Linear Scan Instead of Halving",
    detail:
      "Checking elements one by one (O(n)) instead of jumping to mid = floor((low + high) / 2).",
  },
  {
    title: "1-Based vs. 0-Based Indexing",
    detail:
      "Starting low at 1 instead of 0, or high at n instead of n - 1.",
  },
  {
    title: "Missing + 1 / - 1 Updates",
    detail:
      "Setting low = mid or high = mid instead of low = mid + 1 / high = mid - 1 (risks infinite loops).",
  },
  {
    title: "Discarding the Wrong Half",
    detail:
      "Updating high when array[mid] < target instead of moving low right (or vice versa).",
  },
  {
    title: "Skipping Final Index or Inspection Count",
    detail:
      "Stopping at the comparison without stating the exact final index and total middle elements inspected.",
  },
];

interface PracticeProblemCardProps {
  lastCheckpoints?: Checkpoints;
  hasAttempted: boolean;
}

export function PracticeProblemCard({
  lastCheckpoints,
  hasAttempted,
}: PracticeProblemCardProps) {
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [mistakesOpen, setMistakesOpen] = useState(false);

  const showLiveStatus = hasAttempted && Boolean(lastCheckpoints);
  const verifiedCount = showLiveStatus
    ? CHECKLIST_ITEMS.filter((item) => lastCheckpoints?.[item.key]).length
    : 0;

  return (
    <section
      aria-label="Practice Problem and Concept Card"
      className="sticky top-2 z-20 lg:top-6 rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-sm"
    >
      {/* Header + Target Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-800">
            Practice Problem
          </p>
          <h2 className="font-serif text-xl sm:text-2xl text-[#0F172A] leading-snug">
            Trace Binary Search
          </h2>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
          <Target className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
          Target: <span className="font-mono font-bold">{TARGET_VALUE}</span>
        </span>
      </div>

      {/* Sorted Array Strip (0-based index labels above tiles, horizontal scroll on narrow viewports) */}
      <div className="mt-3.5">
        <div className="flex items-center justify-between text-xs text-[#475569] mb-1.5">
          <span>Sorted Array (0-based indices)</span>
          <span className="font-mono text-[11px] text-slate-500">n = 9</span>
        </div>
        <div className="overflow-x-auto pb-1">
          <div className="inline-flex min-w-full justify-between gap-1.5 sm:gap-2">
            {PRACTICE_ARRAY.map((val, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center shrink-0 min-w-[2.25rem] sm:min-w-[2.5rem]"
              >
                <span className="font-mono text-[11px] font-medium text-[#475569] mb-1">
                  {idx}
                </span>
                <div className="flex h-10 w-9 sm:h-11 sm:w-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFB] font-mono text-sm font-semibold text-[#0F172A] shadow-2xs">
                  {val}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5-Point Live Checkpoint Tracker */}
      <div className="mt-4 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setChecklistOpen((v) => !v)}
          aria-expanded={checklistOpen}
          className="flex w-full items-center justify-between text-left text-xs font-semibold text-[#0F172A] lg:cursor-default"
        >
          <span className="inline-flex items-center gap-1.5">
            <CheckSquare
              className="h-3.5 w-3.5 text-teal-700"
              aria-hidden="true"
            />
            <span>Include in Your Explanation</span>
            {showLiveStatus ? (
              <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0F172A]">
                {verifiedCount} / 5 verified
              </span>
            ) : (
              <span className="text-[#475569] font-normal">
                (5 checkpoints)
              </span>
            )}
          </span>
          <span className="lg:hidden text-[#475569]">
            {checklistOpen ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
        </button>

        <ul
          className={`mt-2.5 space-y-2 text-xs ${
            checklistOpen ? "block" : "hidden lg:block"
          }`}
        >
          {CHECKLIST_ITEMS.map((item) => {
            const isVerified = showLiveStatus && lastCheckpoints?.[item.key];
            const isMissing = showLiveStatus && !lastCheckpoints?.[item.key];

            return (
              <li
                key={item.key}
                className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 transition-colors duration-300 ${
                  isVerified
                    ? "bg-emerald-50/80 text-emerald-950"
                    : isMissing
                    ? "bg-rose-50/70 text-[#0F172A]"
                    : "text-[#475569]"
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {isVerified ? (
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0 text-[#047857] transition-transform duration-300"
                      aria-hidden="true"
                    />
                  ) : isMissing ? (
                    <AlertCircle
                      className="h-3.5 w-3.5 shrink-0 text-[#BE123C]"
                      aria-hidden="true"
                    />
                  ) : (
                    <span
                      className="h-1.5 w-1.5 mx-1 shrink-0 rounded-full bg-slate-400"
                      aria-hidden="true"
                    />
                  )}
                  <span className="leading-snug">{item.label}</span>
                </span>

                {isMissing && (
                  <span className="shrink-0 rounded-full border border-rose-200 bg-[#FFF1F2] px-2 py-0.5 text-[10px] font-semibold text-[#BE123C]">
                    Missing
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Concept Card Notes Accordion */}
      <div className="mt-3 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setNotesOpen((v) => !v)}
          aria-expanded={notesOpen}
          className="flex w-full items-center justify-between text-left text-xs font-semibold text-teal-900 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 rounded cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <BookOpen className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Concept Card Notes
          </span>
          {notesOpen ? (
            <ChevronUp className="h-4 w-4 text-[#475569]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#475569]" aria-hidden="true" />
          )}
        </button>

        {notesOpen && (
          <div className="animate-fade-slide-up mt-2.5 space-y-2 rounded-xl border border-slate-200/80 bg-[#F8FAFB] p-3 text-xs text-[#475569]">
            <p>
              <strong className="text-[#0F172A]">Midpoint:</strong>{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#0F172A] border border-slate-200">
                mid = floor((low + high) / 2)
              </code>
            </p>
            <p>
              <strong className="text-[#0F172A]">Boundary updates:</strong> If{" "}
              <code className="font-mono text-[11px] text-[#0F172A]">
                array[mid] &lt; target
              </code>
              , set{" "}
              <code className="font-mono text-[11px] text-[#0F172A]">
                low = mid + 1
              </code>
              . If{" "}
              <code className="font-mono text-[11px] text-[#0F172A]">
                array[mid] &gt; target
              </code>
              , set{" "}
              <code className="font-mono text-[11px] text-[#0F172A]">
                high = mid - 1
              </code>
              .
            </p>
            <p>
              <strong className="text-[#0F172A]">Termination:</strong> Repeat{" "}
              <code className="font-mono text-[11px] text-[#0F172A]">
                while low &lt;= high
              </code>
              . If{" "}
              <code className="font-mono text-[11px] text-[#0F172A]">
                low &gt; high
              </code>
              , target is not present.
            </p>
            <p>
              <strong className="text-[#0F172A]">Complexity:</strong>{" "}
              <span className="font-mono text-[11px] text-[#0F172A]">
                O(log n)
              </span>{" "}
              time,{" "}
              <span className="font-mono text-[11px] text-[#0F172A]">O(1)</span>{" "}
              iterative auxiliary space.
            </p>
          </div>
        )}
      </div>

      {/* Common Binary Search Mistakes Accordion */}
      <div className="mt-3 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setMistakesOpen((v) => !v)}
          aria-expanded={mistakesOpen}
          className="flex w-full items-center justify-between text-left text-xs font-semibold text-amber-900 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 rounded cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5">
            <ShieldAlert
              className="h-3.5 w-3.5 text-amber-600"
              aria-hidden="true"
            />
            Common Binary Search Mistakes to Avoid
          </span>
          {mistakesOpen ? (
            <ChevronUp className="h-4 w-4 text-[#475569]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#475569]" aria-hidden="true" />
          )}
        </button>

        {mistakesOpen && (
          <ul className="animate-fade-slide-up mt-2.5 space-y-2 rounded-xl border border-amber-200/70 bg-amber-50/40 p-3 text-xs text-[#475569]">
            {COMMON_MISTAKES.map((m, idx) => (
              <li key={idx} className="leading-relaxed">
                <strong className="text-[#0F172A]">
                  {idx + 1}. {m.title}:
                </strong>{" "}
                {m.detail}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
