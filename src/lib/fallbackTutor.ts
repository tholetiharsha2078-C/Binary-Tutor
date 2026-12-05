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

const CONCEPT_QA_RULES: Array<{ pattern: RegExp; answer: string }> = [
  {
    pattern: /\b(time\s+complexity|big\s*o|o\s*\(\s*log|how\s+fast|runtime|efficiency)\b/i,
    answer:
      "Binary Search has O(log n) time complexity because each iteration eliminates roughly half of the remaining search range.",
  },
  {
    pattern: /\b(space\s+complexity|auxiliary\s+space|memory)\b/i,
    answer:
      "The iterative Binary Search approach uses O(1) auxiliary space because it only tracks index pointers (low, high, and mid).",
  },
  {
    pattern: /\b(why\s+.*sorted|must\s+be\s+sorted|unsorted|ascending)\b/i,
    answer:
      "Binary Search requires an array sorted in ascending order so comparing array[mid] with the target reliably tells you which half can be discarded.",
  },
  {
    pattern: /\b(not\s+(present|found|in\s+the\s+(array|list))|absent|terminate|termination|stop|low\s*>\s*high)\b/i,
    answer:
      "Binary Search repeats while low <= high. If low becomes greater than high, the search range is invalid and the target is not present.",
  },
  {
    pattern: /\b(mid\s+formula|calculate\s+mid|middle\s+index|floor)\b/i,
    answer:
      "The middle index is calculated as mid = floor((low + high) / 2) using 0-based indexing.",
  },
];

const BINARY_SEARCH_DOMAIN_PATTERN =
  /\b(binary|search|array|target|mid|middle|low|high|index|indices|sorted|half|halves|iteration|step|element|inspect|compare|31|23|38|12|17|42|56|complexity|log|o\(1\)|floor|help|stuck|start|don't\s+know|dont\s+know)\b/i;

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
        "Review each low, high, and mid update in the worked trace, then click Start New Run to trace finding 31 independently.",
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

  // Concept Card factual question (e.g., time complexity, space complexity, why sorted)
  const matchedConcept = CONCEPT_QA_RULES.find((rule) =>
    rule.pattern.test(trimmed)
  );
  const looksLikeQuestion =
    trimmed.includes("?") ||
    /^(what|why|how|when|does|is|can|tell|explain)\b/i.test(trimmed);

  if (matchedConcept && looksLikeQuestion) {
    const nextHintAction =
      state.turnCount >= 1 && !state.clarificationUsed && state.hintsGiven >= 1
        ? "HINT_2"
        : "HINT_1";
    return {
      classification: "PARTIAL",
      checkpoints: {
        initial_bounds: false,
        mid_sequence: false,
        boundary_updates: false,
        final_index: false,
        elements_inspected: false,
      },
      detected_misconception: "Asked a Concept Card question without tracing the target",
      action: nextHintAction,
      tutor_message: `${matchedConcept.answer} Now try applying that to trace how Binary Search locates 31 in the array shown.`,
      summary_reason:
        "You asked about Binary Search concepts but did not complete the step-by-step trace for finding 31.",
      next_step:
        "Practice tracing the initial bounds, midpoint comparisons, and low/high updates for target 31.",
    };
  }

  // Off-topic check (unrelated message with zero Binary Search / numeric trace terms)
  if (!BINARY_SEARCH_DOMAIN_PATTERN.test(trimmed) && !/\b[0-8]\b/.test(trimmed)) {
    return {
      classification: "OFF_TOPIC",
      checkpoints: {
        initial_bounds: false,
        mid_sequence: false,
        boundary_updates: false,
        final_index: false,
        elements_inspected: false,
      },
      detected_misconception: "Off-topic message",
      action: "REDIRECT",
      tutor_message:
        "Let's stay focused on the Binary Search practice problem. Please explain how Binary Search locates 31 in the sorted array shown.",
      summary_reason:
        "Your responses stayed off-topic and did not trace how Binary Search locates 31.",
      next_step:
        "Review the worked Binary Search trace and click Start New Run to trace finding 31 step by step.",
    };
  }

  const combinedLearnerText = [
    ...state.history.filter((m) => m.role === "learner").map((m) => m.content),
    trimmed,
  ].join(" ");

  const coreTokens = ["0", "8", "4", "6", "5", "23", "38", "31", "3"];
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
        initial_bounds:
          containsToken(combinedLearnerText, "0") &&
          containsToken(combinedLearnerText, "8"),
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
