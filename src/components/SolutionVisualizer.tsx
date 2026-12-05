"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Play,
  Pause,
  RotateCcw,
} from "lucide-react";
import type { ReferenceSolution } from "@/lib/types";

interface SolutionVisualizerProps {
  referenceSolution: ReferenceSolution;
}

const SPEED_OPTIONS = [0.75, 1, 1.5] as const;
const BASE_STEP_MS = 2200;

export function SolutionVisualizer({
  referenceSolution,
}: SolutionVisualizerProps) {
  const { practiceArray, targetValue, steps, result, explanation } =
    referenceSolution;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEED_OPTIONS)[number]>(1);

  const activeStep = steps[activeIndex] ?? steps[0];

  useEffect(() => {
    if (!isPlaying) return;
    if (activeIndex >= steps.length - 1) {
      return;
    }

    const delay = Math.round(BASE_STEP_MS / speed);
    const timer = setTimeout(() => {
      setActiveIndex((prev) => {
        const next = Math.min(steps.length - 1, prev + 1);
        if (next >= steps.length - 1) {
          setIsPlaying(false);
        }
        return next;
      });
    }, delay);

    return () => clearTimeout(timer);
  }, [isPlaying, activeIndex, speed, steps.length]);

  if (!activeStep) return null;

  const isTargetFoundStep = activeStep.midValue === targetValue;
  const progressPercent = Math.round(((activeIndex + 1) / steps.length) * 100);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (activeIndex >= steps.length - 1) {
      setActiveIndex(0);
    }
    setIsPlaying(true);
  };

  const handleReplay = () => {
    setActiveIndex(0);
    setIsPlaying(true);
  };

  const handleSelectIteration = (idx: number) => {
    setIsPlaying(false);
    setActiveIndex(idx);
  };

  return (
    <section
      aria-label="Interactive Worked Solution Visualizer"
      className="animate-fade-slide-up rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-6 shadow-sm space-y-5"
    >
      {/* Header & Written Explanation */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-800">
              Visual Walkthrough Player
            </p>
            <h2 className="font-serif text-2xl text-[#0F172A]">
              Step-by-Step Binary Search Trace
            </h2>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#047857]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Found {result.target} at index {result.foundIndex}
          </span>
        </div>

        <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">
          {explanation}
        </p>
      </div>

      {/* Interactive Player & Stepper */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFB] p-4 sm:p-5">
        {/* Playback + Iteration Controls */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#064E59] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#03232A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Play
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Replay
            </button>

            <div
              role="group"
              aria-label="Playback speed"
              className="inline-flex items-center rounded-full border border-[#E2E8F0] bg-white p-0.5"
            >
              {SPEED_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSpeed(opt)}
                  aria-pressed={speed === opt}
                  className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold transition cursor-pointer ${
                    speed === opt
                      ? "bg-[#064E59] text-white"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  {opt}×
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectIteration(Math.max(0, activeIndex - 1))}
              disabled={activeIndex === 0}
              aria-label="Previous iteration"
              className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A] transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Prev
            </button>

            <div
              role="tablist"
              aria-label="Binary Search Iterations"
              className="flex items-center gap-1"
            >
              {steps.map((step, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={step.iteration}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleSelectIteration(idx)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 cursor-pointer ${
                      isSelected
                        ? "bg-[#064E59] text-white shadow-xs"
                        : "bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]"
                    }`}
                  >
                    {step.iteration}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                handleSelectIteration(
                  Math.min(steps.length - 1, activeIndex + 1)
                )
              }
              disabled={activeIndex === steps.length - 1}
              aria-label="Next iteration"
              className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F172A] transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Animated Progress Bar */}
        <div
          className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-200"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={activeIndex + 1}
          aria-label="Walkthrough progress"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#064E59] via-teal-500 to-[#047857] transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Array Pointer Visualization */}
        <div className="overflow-x-auto pb-2">
          <div className="inline-flex min-w-full justify-between gap-2 pt-1">
            {practiceArray.map((val, idx) => {
              const isEliminated =
                idx < activeStep.low || idx > activeStep.high;
              const isLow = idx === activeStep.low;
              const isMid = idx === activeStep.mid;
              const isHigh = idx === activeStep.high;
              const isFoundTile = isTargetFoundStep && isMid;

              return (
                <div
                  key={idx}
                  className={`flex flex-col items-center shrink-0 min-w-[2.75rem] transition-all duration-500 ${
                    isEliminated
                      ? "opacity-30 scale-95"
                      : "opacity-100 scale-100"
                  }`}
                >
                  <span className="font-mono text-[11px] font-medium text-[#475569] mb-1">
                    {idx}
                  </span>

                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border font-mono text-sm font-bold transition-all duration-500 ${
                      isFoundTile
                        ? "border-emerald-500 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-400/60 shadow-sm"
                        : isMid
                        ? "border-amber-400 bg-amber-50 text-amber-950 ring-2 ring-amber-300/70 shadow-sm"
                        : isEliminated
                        ? "border-slate-200 bg-slate-100 text-slate-400"
                        : "border-[#CBD5E1] bg-white text-[#0F172A] shadow-2xs"
                    }`}
                  >
                    {val}
                  </div>

                  {/* Stacked flex group for pointers so low, mid, high never overlap */}
                  <div className="mt-2 flex flex-col items-center gap-1 min-h-[3.75rem]">
                    {isLow && (
                      <span className="rounded-md bg-teal-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white transition-all duration-300">
                        low
                      </span>
                    )}
                    {isMid && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold transition-all duration-300 ${
                          isFoundTile
                            ? "bg-[#047857] text-white"
                            : "bg-amber-400 text-amber-950"
                        }`}
                      >
                        mid
                      </span>
                    )}
                    {isHigh && (
                      <span className="rounded-md bg-slate-700 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white transition-all duration-300">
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
          className={`mt-3 rounded-xl border p-3 text-xs sm:text-sm transition-colors duration-300 ${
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
                {activeStep.mid} (array[{activeStep.mid}] ={" "}
                {activeStep.midValue})
              </span>
            </p>
            {isTargetFoundStep && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#047857] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Target Found
              </span>
            )}
          </div>
          <p className="mt-1 text-[#475569]">{activeStep.decision}</p>
        </div>
      </div>

      {/* Synchronized Reference Trace Table */}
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
                className={`transition-colors duration-300 ${
                  idx === activeIndex ? "bg-teal-50/70" : ""
                }`}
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
          <strong className="font-mono">
            {result.middleElementsInspected}
          </strong>
        </span>
      </div>
    </section>
  );
}
