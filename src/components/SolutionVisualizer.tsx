"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, CheckCircle2 } from "lucide-react";
import type { ReferenceSolution } from "@/lib/types";

interface SolutionVisualizerProps {
  referenceSolution: ReferenceSolution;
}

export function SolutionVisualizer({
  referenceSolution,
}: SolutionVisualizerProps) {
  const { practiceArray, targetValue, steps, result, explanation } =
    referenceSolution;

  const [activeIndex, setActiveIndex] = useState(0);
  const activeStep = steps[activeIndex] ?? steps[0];

  if (!activeStep) return null;

  const isTargetFoundStep = activeStep.midValue === targetValue;

  return (
    <section
      aria-label="Interactive Worked Solution Visualizer"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-6 shadow-sm space-y-5"
    >
      {/* Header & Written Explanation */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-800">
              Worked Solution
            </p>
            <h2 className="font-serif text-2xl text-[#0F172A]">
              Step-by-Step Binary Search Trace
            </h2>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Found {result.target} at index {result.foundIndex}
          </span>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">
          {explanation}
        </p>
      </div>

      {/* Interactive Stepper Controls */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFB] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div
            role="tablist"
            aria-label="Binary Search Iterations"
            className="flex flex-wrap items-center gap-1.5"
          >
            {steps.map((step, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={step.iteration}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveIndex(idx)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 cursor-pointer ${
                    isSelected
                      ? "bg-[#064E59] text-white shadow-xs"
                      : "bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  Iteration {step.iteration}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              disabled={activeIndex === 0}
              aria-label="Previous iteration"
              className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-semibold text-[#0F172A] transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveIndex((i) => Math.min(steps.length - 1, i + 1))
              }
              disabled={activeIndex === steps.length - 1}
              aria-label="Next iteration"
              className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-semibold text-[#0F172A] transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Array Pointer Visualization */}
        <div className="overflow-x-auto pb-2">
          <div className="inline-flex min-w-full justify-between gap-2 pt-1">
            {practiceArray.map((val, idx) => {
              const isEliminated = idx < activeStep.low || idx > activeStep.high;
              const isLow = idx === activeStep.low;
              const isMid = idx === activeStep.mid;
              const isHigh = idx === activeStep.high;
              const isFoundTile = isTargetFoundStep && isMid;

              return (
                <div
                  key={idx}
                  className={`flex flex-col items-center shrink-0 min-w-[2.75rem] transition-opacity ${
                    isEliminated ? "opacity-35" : "opacity-100"
                  }`}
                >
                  <span className="font-mono text-[11px] font-medium text-[#475569] mb-1">
                    {idx}
                  </span>

                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border font-mono text-sm font-bold transition ${
                      isFoundTile
                        ? "border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-400/50"
                        : isMid
                        ? "border-amber-400 bg-amber-50 text-amber-950 ring-2 ring-amber-300/60"
                        : isEliminated
                        ? "border-slate-200 bg-slate-100 text-slate-400"
                        : "border-[#CBD5E1] bg-white text-[#0F172A]"
                    }`}
                  >
                    {val}
                  </div>

                  {/* Stacked flex group for pointers so low, mid, high never overlap */}
                  <div className="mt-2 flex flex-col items-center gap-1 min-h-[3.75rem]">
                    {isLow && (
                      <span className="rounded-md bg-teal-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                        low
                      </span>
                    )}
                    {isMid && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                          isFoundTile
                            ? "bg-emerald-600 text-white"
                            : "bg-amber-400 text-amber-950"
                        }`}
                      >
                        mid
                      </span>
                    )}
                    {isHigh && (
                      <span className="rounded-md bg-slate-700 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                        high
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Step Callout */}
        <div
          className={`mt-3 rounded-xl border p-3 text-xs sm:text-sm ${
            isTargetFoundStep
              ? "border-emerald-200 bg-emerald-50 text-emerald-950"
              : "border-slate-200 bg-white text-[#0F172A]"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">
              Iteration {activeStep.iteration}:{" "}
              <span className="font-mono font-normal">
                low={activeStep.low}, high={activeStep.high}, mid=
                {activeStep.mid} (array[{activeStep.mid}] = {activeStep.midValue})
              </span>
            </p>
            {isTargetFoundStep && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Target Found
              </span>
            )}
          </div>
          <p className="mt-1 text-[#475569]">{activeStep.decision}</p>
        </div>
      </div>

      {/* Reference Trace Table */}
      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
        <table className="w-full text-left text-xs sm:text-sm border-collapse">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFB] text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
              <th className="px-3 py-2.5">Iteration</th>
              <th className="px-3 py-2.5">Low</th>
              <th className="px-3 py-2.5">High</th>
              <th className="px-3 py-2.5">Mid</th>
              <th className="px-3 py-2.5">Array[Mid]</th>
              <th className="px-3 py-2.5">Decision</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {steps.map((step, idx) => (
              <tr
                key={step.iteration}
                className={idx === activeIndex ? "bg-teal-50/50" : ""}
              >
                <td className="px-3 py-2.5 font-mono font-semibold text-[#0F172A]">
                  {step.iteration}
                </td>
                <td className="px-3 py-2.5 font-mono text-[#475569]">
                  {step.low}
                </td>
                <td className="px-3 py-2.5 font-mono text-[#475569]">
                  {step.high}
                </td>
                <td className="px-3 py-2.5 font-mono font-semibold text-[#0F172A]">
                  {step.mid}
                </td>
                <td className="px-3 py-2.5 font-mono font-semibold text-[#0F172A]">
                  {step.midValue}
                </td>
                <td className="px-3 py-2.5 text-[#475569]">{step.decision}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Final Result Strip */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFB] px-4 py-3 text-xs font-medium text-[#0F172A]">
        <span>
          Target: <strong className="font-mono">{result.target}</strong>
        </span>
        <span className="text-slate-300" aria-hidden="true">
          |
        </span>
        <span>
          Found at index:{" "}
          <strong className="font-mono">{result.foundIndex}</strong>
        </span>
        <span className="text-slate-300" aria-hidden="true">
          |
        </span>
        <span>
          Middle elements inspected:{" "}
          <strong className="font-mono">{result.middleElementsInspected}</strong>
        </span>
      </div>
    </section>
  );
}
