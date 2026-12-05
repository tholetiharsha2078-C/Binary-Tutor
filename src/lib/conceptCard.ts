import type { ReferenceResult, ReferenceSolution, ReferenceStep } from "./types";

export const PRACTICE_ARRAY = [3, 8, 12, 17, 23, 31, 38, 42, 56] as const;

export const TARGET_VALUE = 31;

export const REFERENCE_STEPS: readonly ReferenceStep[] = [
  {
    iteration: 1,
    low: 0,
    high: 8,
    mid: 4,
    midValue: 23,
    decision: "31 is greater than 23. Discard left half and set low = 5.",
  },
  {
    iteration: 2,
    low: 5,
    high: 8,
    mid: 6,
    midValue: 38,
    decision: "31 is smaller than 38. Discard right half and set high = 5.",
  },
  {
    iteration: 3,
    low: 5,
    high: 5,
    mid: 5,
    midValue: 31,
    decision: "31 equals array[5]. Target found at index 5.",
  },
] as const;

export const REFERENCE_RESULT: ReferenceResult = {
  target: 31,
  foundIndex: 5,
  middleElementsInspected: 3,
  searchSuccessful: true,
} as const;

export const REFERENCE_EXPLANATION =
  "Binary Search starts with the sorted range [0..8] and checks the midpoint index 4 (value 23). " +
  "Because 31 > 23, it discards the left half to narrow the range to [5..8] and checks midpoint index 6 (value 38). " +
  "Because 31 < 38, it discards the right half to narrow the range to [5..5] and finds 31 at index 5 in 3 middle-element inspections.";

export const CONCEPT_CARD_TEXT = `Binary Search Concept Card:
- Input requirement: The array must be sorted in ascending order (distinct elements assumed).
- Indexing: 0-based indexing.
- Initialization: low = 0, high = n - 1 (where n is the array length).
- Midpoint formula: mid = floor((low + high) / 2).
- Comparison rules (repeat while low <= high):
  - If array[mid] === target: target is found at index mid.
  - If array[mid] < target: discard the left half and set low = mid + 1.
  - If array[mid] > target: discard the right half and set high = mid - 1.
- Termination when absent: If low > high, the target is not present in the array.
- Efficiency: Halves the remaining search range on each iteration. Time complexity is O(log n), and iterative auxiliary space is O(1).`;

export const REFERENCE_SOLUTION: ReferenceSolution = {
  practiceArray: PRACTICE_ARRAY,
  targetValue: TARGET_VALUE,
  steps: REFERENCE_STEPS,
  result: REFERENCE_RESULT,
  explanation: REFERENCE_EXPLANATION,
};
