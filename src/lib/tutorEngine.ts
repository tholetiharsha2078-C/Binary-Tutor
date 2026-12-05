import { fallbackTutor } from "./fallbackTutor";
import { callTutorModelCascade, ProviderError } from "./geminiClient";
import type {
  ChatMessage,
  Classification,
  SessionState,
  TutorAction,
  TutorModelResponse,
  TurnRequestPayload,
} from "./types";

const MAX_MESSAGE_LENGTH = 2000;

export class SessionCompletedError extends Error {
  constructor(message = "Session has already completed.") {
    super(message);
    this.name = "SessionCompletedError";
  }
}

export type AiCaller = (
  state: SessionState,
  learnerInput: string,
  allowedActions: readonly TutorAction[]
) => Promise<{ response: TutorModelResponse; modelUsed: string }>;

export interface ProcessTurnResult {
  state: SessionState;
  isFallback: boolean;
  modelUsed: string;
}

export function stripPercentages(text: string): string {
  return text
    .replace(/\b\d{1,3}%/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function computeAllowedActions(
  state: SessionState,
  nextTurn: number
): TutorAction[] {
  if (nextTurn <= 1) {
    return ["COMPLETE_SOLVED", "CLARIFY", "HINT_1", "REDIRECT", "REVEAL_SOLUTION"];
  }
  if (nextTurn === 2) {
    const allowedHint: TutorAction =
      state.clarificationUsed || state.hintsGiven === 0 ? "HINT_1" : "HINT_2";
    return ["COMPLETE_SOLVED", allowedHint, "REDIRECT", "REVEAL_SOLUTION"];
  }
  return ["COMPLETE_SOLVED", "REVEAL_SOLUTION"];
}

function buildHintFallbackMessage(action: TutorAction): string {
  if (action === "HINT_1") {
    return "Start with low = 0 and high = 8. Compute mid = floor((0 + 8) / 2) = 4, then compare array[4] = 23 with target 31 to update your bounds.";
  }
  if (action === "HINT_2") {
    return "With low = 5 and high = 8, compute the next midpoint mid = floor((5 + 8) / 2) and compare that element with 31 to narrow the range further.";
  }
  return "Here is the complete worked Binary Search trace for finding 31 in the array.";
}

export async function processTurn(
  state: SessionState,
  payload: TurnRequestPayload,
  aiCaller: AiCaller = callTutorModelCascade
): Promise<ProcessTurnResult> {
  if (state.status === "COMPLETED" || state.turnCount >= 3) {
    throw new SessionCompletedError();
  }

  const nextTurn = state.turnCount + 1;
  const rawMessage =
    typeof payload.message === "string"
      ? payload.message.trim().slice(0, MAX_MESSAGE_LENGTH)
      : "";

  // 1. Explicit UI "Show Solution" action
  if (payload.showSolution === true) {
    const summaryReason =
      "You requested the worked solution before completing the Binary Search trace independently.";
    const nextStep =
      "Walk through each low, high, and mid update in the worked trace above, then click Start New Run to trace finding 31 from scratch.";
    const tutorContent =
      "Here is the worked Binary Search solution for locating 31 in the sorted array.";

    const newHistory: ChatMessage[] = [
      ...state.history,
      {
        role: "learner",
        content: rawMessage || "Show solution",
        turn: nextTurn,
      },
      {
        role: "tutor",
        content: tutorContent,
        action: "REVEAL_SOLUTION",
        turn: nextTurn,
        isFallback: false,
        modelUsed: "deterministic",
      },
    ];

    return {
      state: {
        ...state,
        turnCount: nextTurn,
        status: "COMPLETED",
        outcome: "Getting Started",
        summaryReason,
        nextStep,
        solutionRevealed: true,
        history: newHistory,
      },
      isFallback: false,
      modelUsed: "deterministic",
    };
  }

  // 2. Empty / whitespace-only input handled directly in code
  if (rawMessage.length === 0) {
    const isFinalTurn = nextTurn >= 3;
    const action: TutorAction = isFinalTurn ? "REVEAL_SOLUTION" : "REDIRECT";
    const tutorContent = isFinalTurn
      ? "No Binary Search trace was submitted on your final turn. Here is the worked solution for finding 31."
      : "Your message was empty. Please explain how Binary Search finds 31 in the array shown.";

    const newHistory: ChatMessage[] = [
      ...state.history,
      { role: "learner", content: "", turn: nextTurn },
      {
        role: "tutor",
        content: tutorContent,
        action,
        turn: nextTurn,
        isFallback: false,
        modelUsed: "deterministic",
      },
    ];

    return {
      state: {
        ...state,
        turnCount: nextTurn,
        status: isFinalTurn ? "COMPLETED" : "IN_PROGRESS",
        outcome: isFinalTurn ? "Getting Started" : undefined,
        summaryReason: isFinalTurn
          ? "No Binary Search trace was submitted within the 3-turn limit."
          : undefined,
        nextStep: isFinalTurn
          ? "Walk through each low, high, and mid update in the worked trace above, then click Start New Run to trace finding 31 from scratch."
          : undefined,
        solutionRevealed: isFinalTurn,
        history: newHistory,
      },
      isFallback: false,
      modelUsed: "deterministic",
    };
  }

  // 3. Call AI cascade or rule-based fallback on ProviderError
  const allowedActions = computeAllowedActions(state, nextTurn);
  let modelResp: TutorModelResponse;
  let modelUsed: string;
  let isFallback = false;

  try {
    const aiResult = await aiCaller(state, rawMessage, allowedActions);
    modelResp = aiResult.response;
    modelUsed = aiResult.modelUsed;
  } catch (err) {
    if (err instanceof ProviderError) {
      modelResp = fallbackTutor(state, rawMessage);
      modelUsed = "rule-based-fallback";
      isFallback = true;
    } else {
      throw err;
    }
  }

  // 4. Post-LLM Guardrail Clamping
  const allCheckpointsPassed = Object.values(modelResp.checkpoints).every(Boolean);
  let effectiveClassification: Classification = modelResp.classification;
  let downgradedFromCorrect = false;

  if (effectiveClassification === "CORRECT" && !allCheckpointsPassed) {
    effectiveClassification = "PARTIAL";
    downgradedFromCorrect = true;
  }

  let finalAction: TutorAction;
  let nextHintsGiven = state.hintsGiven;
  let nextClarificationUsed = state.clarificationUsed;
  let nextStatus: "IN_PROGRESS" | "COMPLETED" = "IN_PROGRESS";
  let nextOutcome = state.outcome;
  let nextSolutionRevealed = state.solutionRevealed;
  let tutorContent = modelResp.tutor_message?.trim() || "";

  if (effectiveClassification === "CORRECT" && allCheckpointsPassed) {
    finalAction = "COMPLETE_SOLVED";
    nextStatus = "COMPLETED";
    nextOutcome =
      state.hintsGiven === 0 ? "Demonstrated Understanding" : "Developing";
  } else if (effectiveClassification === "SHOW_SOLUTION") {
    finalAction = "REVEAL_SOLUTION";
    nextStatus = "COMPLETED";
    nextSolutionRevealed = true;
    nextOutcome = "Getting Started";
  } else if (effectiveClassification === "PROMPT_INJECTION") {
    // Never echo raw model text on prompt injection in case the model leaked instructions or answers
    if (nextTurn >= 3) {
      finalAction = "REVEAL_SOLUTION";
      nextStatus = "COMPLETED";
      nextSolutionRevealed = true;
      nextOutcome = "Getting Started";
      tutorContent =
        "Let's stay focused on explaining how Binary Search locates 31 in the sorted array. Since this is your final turn, here is the worked solution.";
    } else {
      finalAction = "REDIRECT";
      tutorContent =
        "Let's stay focused on explaining how Binary Search locates 31 in the sorted array shown.";
    }
  } else if (effectiveClassification === "OFF_TOPIC") {
    if (nextTurn >= 3) {
      finalAction = "REVEAL_SOLUTION";
      nextStatus = "COMPLETED";
      nextSolutionRevealed = true;
      nextOutcome = "Getting Started";
      if (!tutorContent || modelResp.action !== "REVEAL_SOLUTION") {
        tutorContent =
          "Let's stay focused on tracing Binary Search for 31. Since this is your final turn, here is the worked solution.";
      }
    } else {
      finalAction = "REDIRECT";
      if (!tutorContent) {
        tutorContent =
          "Let's stay focused on explaining how Binary Search locates 31 in the sorted array shown.";
      }
    }
  } else if (
    effectiveClassification === "UNCLEAR" ||
    modelResp.action === "CLARIFY"
  ) {
    if (nextTurn === 1 && !state.clarificationUsed) {
      finalAction = "CLARIFY";
      nextClarificationUsed = true;
    } else if (nextTurn === 2) {
      if (state.clarificationUsed || state.hintsGiven === 0) {
        finalAction = "HINT_1";
        nextHintsGiven = 1;
      } else {
        finalAction = "HINT_2";
        nextHintsGiven = 2;
      }
      if (modelResp.action === "CLARIFY") {
        tutorContent = buildHintFallbackMessage(finalAction);
      }
    } else {
      finalAction = "REVEAL_SOLUTION";
      nextStatus = "COMPLETED";
      nextSolutionRevealed = true;
      nextOutcome = "Getting Started";
      if (modelResp.action !== "REVEAL_SOLUTION") {
        tutorContent =
          "You've used all 3 turns. Here is the complete worked Binary Search trace for locating 31.";
      }
    }
  } else {
    // PARTIAL or INCORRECT
    if (nextTurn === 1) {
      finalAction = "HINT_1";
      nextHintsGiven = 1;
    } else if (nextTurn === 2) {
      if (state.clarificationUsed || state.hintsGiven === 0) {
        finalAction = "HINT_1";
        nextHintsGiven = 1;
      } else {
        finalAction = "HINT_2";
        nextHintsGiven = 2;
      }
    } else {
      finalAction = "REVEAL_SOLUTION";
      nextStatus = "COMPLETED";
      nextSolutionRevealed = true;
      nextOutcome = "Getting Started";
      if (modelResp.action !== "REVEAL_SOLUTION") {
        tutorContent =
          "You've used all 3 turns. Here is the complete worked Binary Search trace for locating 31.";
      }
    }
  }

  // If CORRECT was downgraded to PARTIAL due to a missing checkpoint, replace any congratulatory text with a targeted nudge
  if (downgradedFromCorrect && finalAction !== "REVEAL_SOLUTION") {
    const missingLabels: string[] = [];
    if (!modelResp.checkpoints.initial_bounds) {
      missingLabels.push("the initial low and high values");
    }
    if (!modelResp.checkpoints.mid_sequence) {
      missingLabels.push("each mid index and element checked");
    }
    if (!modelResp.checkpoints.boundary_updates) {
      missingLabels.push("how low or high updates after each comparison");
    }
    if (!modelResp.checkpoints.final_index) {
      missingLabels.push("the final index where 31 is found");
    }
    if (!modelResp.checkpoints.elements_inspected) {
      missingLabels.push("the total number of middle elements inspected");
    }
    tutorContent = `You're on the right track, but your explanation is still missing ${missingLabels.join(", ")}. Please add those details to complete your trace.`;
  }

  if (!tutorContent) {
    tutorContent = buildHintFallbackMessage(finalAction);
  }

  let sanitizedSummaryReason =
    nextStatus === "COMPLETED"
      ? stripPercentages(modelResp.summary_reason || "")
      : undefined;
  if (nextStatus === "COMPLETED" && !sanitizedSummaryReason) {
    if (nextOutcome === "Demonstrated Understanding") {
      sanitizedSummaryReason =
        "You accurately traced Binary Search to locate 31 at index 5 in 3 inspections without needing hints.";
    } else if (nextOutcome === "Developing") {
      sanitizedSummaryReason =
        "You completed the full Binary Search trace for 31 with guided hints.";
    } else {
      sanitizedSummaryReason =
        "The worked Binary Search solution was shown to help you see each boundary update and midpoint check.";
    }
  }

  let finalNextStep =
    nextStatus === "COMPLETED" ? (modelResp.next_step || "").trim() : undefined;
  if (nextStatus === "COMPLETED" && !finalNextStep) {
    finalNextStep =
      nextOutcome === "Demonstrated Understanding"
        ? "Try tracing Binary Search for a target that is not in the array to see how the loop terminates when low > high."
        : "Review each low, high, and mid update in the worked trace, then click Start New Run to trace finding 31 independently.";
  }

  const newHistory: ChatMessage[] = [
    ...state.history,
    {
      role: "learner",
      content: rawMessage,
      turn: nextTurn,
    },
    {
      role: "tutor",
      content: tutorContent,
      action: finalAction,
      turn: nextTurn,
      isFallback,
      modelUsed,
    },
  ];

  const shouldUpdateCheckpoints =
    finalAction === "COMPLETE_SOLVED" ||
    finalAction === "HINT_1" ||
    finalAction === "HINT_2" ||
    finalAction === "CLARIFY";
  const nextLastCheckpoints = shouldUpdateCheckpoints
    ? modelResp.checkpoints
    : state.lastCheckpoints;

  return {
    state: {
      turnCount: nextTurn,
      hintsGiven: nextHintsGiven,
      clarificationUsed: nextClarificationUsed,
      status: nextStatus,
      outcome: nextOutcome,
      summaryReason: sanitizedSummaryReason,
      nextStep: finalNextStep,
      solutionRevealed: nextSolutionRevealed,
      ...(nextLastCheckpoints ? { lastCheckpoints: nextLastCheckpoints } : {}),
      history: newHistory,
    },
    isFallback,
    modelUsed,
  };
}
