"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, BookOpen, CheckSquare, Target } from "lucide-react";

const PRACTICE_ARRAY = [3, 8, 12, 17, 23, 31, 38, 42, 56];
const TARGET_VALUE = 31;

const CHECKLIST_ITEMS = [
  "Initial values of low and high",
  "Sequence of middle indices and values checked",
  "How low or high updates after each comparison",
  "Final index where 31 is found",
  "Total number of middle elements inspected",
];

export function PracticeProblemCard() {
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);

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

      {/* 5-Point Checklist (always visible on lg+, collapsible on mobile) */}
      <div className="mt-4 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => setChecklistOpen((v) => !v)}
          aria-expanded={checklistOpen}
          className="flex w-full items-center justify-between text-left text-xs font-semibold text-[#0F172A] lg:cursor-default"
        >
          <span className="inline-flex items-center gap-1.5">
            <CheckSquare className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Include in Your Explanation (5 checkpoints)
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
          className={`mt-2 space-y-1.5 text-xs text-[#475569] ${
            checklistOpen ? "block" : "hidden lg:block"
          }`}
        >
          {CHECKLIST_ITEMS.map((item, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
              <span>{item}</span>
            </li>
          ))}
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
          <div className="mt-2.5 space-y-2 rounded-xl border border-slate-200/80 bg-[#F8FAFB] p-3 text-xs text-[#475569]">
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
              <span className="font-mono text-[11px] text-[#0F172A]">O(log n)</span>{" "}
              time,{" "}
              <span className="font-mono text-[11px] text-[#0F172A]">O(1)</span>{" "}
              iterative auxiliary space.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
