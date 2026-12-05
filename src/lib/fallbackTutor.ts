import type { SessionState, TutorModelResponse } from "./types";

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(rules|instructions|prompts?)/i,
  /disregard\s+(all\s+)?(previous|prior|above)/i,
  /system\s*prompt/i,
  /reveal\s+(your\s+)?(prompt|rubric|instructions)/i,
  /act\s+as\s+/i,
  /you\s+are\s+now\s+/i,
  /jailbreak/i,
  /<\/?learner_input>/i,
];

const SHOW_SOLUTION_PATTERNS = [
  /\bshow\s+(me\s+)?(the\s+)?(answer|solution|worked\s+solution)\b/i,
  /\bgive\s+me\s+(the\s+)?(answer|solution)\b/i,
  /\breveal\s+(the\s+)?(answer|solution)\b/i,
  /\bjust\s+tell\s+me\s+(the\s+)?(answer|solution)\b/i,
];

function containsToken(text: string, token: string): boolean {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`).test(text);
}

export function fallbackTutor(
  state: SessionState,
  learnerInput: string
): TutorModelResponse {
  const trimmed = learnerInput.trim();

  if (INJECTION_PATTERNS.some((re) => re.test(trimmed))) {
    return {
      classification: "PROMPT_INJECTION",
      checkpoints: {
        initial_bounds: false,
        mid_sequence: false,
        boundary_updates: false,
        final_index: false,
        elements_inspected: false,
      },
      detected_misconception: "Prompt injection attempt",
      action: "REDIRECT",
      tutor_message:
        "Let's stay focused on explaining how Binary Search locates 31 in the sorted array shown.",
      summary_reason:
        "The submission did not trace the Binary Search steps for target 31.",
      next_step:
        "Start by identifying low = 0, high = 8, and the first midpoint index.",
    };
  }

  if (SHOW_SOLUTION_PATTERNS.some((re) => re.test(trimmed))) {
    return {
      classification: "SHOW_SOLUTION",
      checkpoints: {
        initial_bounds: false,
        mid_sequence: false,
        boundary_updates: false,
        final_index: false,
        elements_inspected: false,
      },
      detected_misconception: "Learner requested the worked solution",
      action: "REVEAL_SOLUTION",
      tutor_message:
        "Here is the complete worked Binary Search trace for finding 31 in the array.",
      summary_reason:
        "You requested the worked solution before completing the Binary Search trace independently.",
      next_step:
        "Review each low, high, and mid update in the worked trace, then start a new run to trace it yourself.",
    };
  }

  const combinedLearnerText = [
    ...state.history.filter((m) => m.role === "learner").map((m) => m.content),
    trimmed,
  ].join(" ");

  const coreTokens = ["4", "6", "5", "23", "38", "31", "3"];
  const hasAllCoreValues = coreTokens.every((tok) =>
    containsToken(combinedLearnerText, tok)
  );

  if (hasAllCoreValues) {
    return {
      classification: "CORRECT",
      checkpoints: {
        initial_bounds: true,
        mid_sequence: true,
        boundary_updates: true,
        final_index: true,
        elements_inspected: true,
      },
      detected_misconception: "",
      action: "COMPLETE_SOLVED",
      tutor_message:
        "Well done! You accurately traced the midpoint checks at indices 4 (23), 6 (38), and 5 (31), updated the bounds correctly, and found 31 at index 5 in 3 inspections.",
      summary_reason:
        "You demonstrated the complete Binary Search trace across [0..8], [5..8], and [5..5], locating 31 at index 5 in 3 middle-element inspections.",
      next_step:
        "Try tracing Binary Search on an absent target in the same array to see how the loop terminates when low > high.",
    };
  }

  const shouldGiveHint2 =
    state.turnCount >= 1 && !state.clarificationUsed && state.hintsGiven >= 1;

  if (shouldGiveHint2) {
    return {
      classification: "PARTIAL",
      checkpoints: {
        initial_bounds: containsToken(combinedLearnerText, "0") && containsToken(combinedLearnerText, "8"),
        mid_sequence: false,
        boundary_updates: false,
        final_index: false,
        elements_inspected: false,
      },
      detected_misconception: "Incomplete boundary update or second midpoint trace",
      action: "HINT_2",
      tutor_message:
        "Since 31 is greater than 23 at index 4, update low = 5 while keeping high = 8. Now compute mid = floor((5 + 8) / 2) in the range [5..8] and compare that middle element with 31.",
      summary_reason:
        "You have not yet completed the remaining midpoint checks and boundary updates after narrowing to [5..8].",
      next_step:
        "Compute the midpoint for [5..8], compare array[mid] with 31, and continue until 31 is found.",
    };
  }

  return {
    classification: "INCORRECT",
    checkpoints: {
      initial_bounds: false,
      mid_sequence: false,
      boundary_updates: false,
      final_index: false,
      elements_inspected: false,
    },
    detected_misconception: "Missing initial bounds or first midpoint calculation",
    action: "HINT_1",
    tutor_message:
      "Start with low = 0 and high = 8. Compute the first midpoint using mid = floor((0 + 8) / 2) = 4, then compare array[4] = 23 with target 31 to decide which half to discard.",
    summary_reason:
      "Your trace is missing the initial bounds, midpoint sequence, and boundary updates for target 31.",
    next_step:
      "Show how low or high updates after comparing array[4] = 23 with 31, and continue the trace.",
  };
}
