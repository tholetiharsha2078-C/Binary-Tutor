export type UnderstandingLabel =
  | "Demonstrated Understanding"
  | "Developing"
  | "Getting Started";

export type Classification =
  | "CORRECT"
  | "PARTIAL"
  | "INCORRECT"
  | "UNCLEAR"
  | "OFF_TOPIC"
  | "PROMPT_INJECTION"
  | "SHOW_SOLUTION";

export type TutorAction =
  | "COMPLETE_SOLVED"
  | "CLARIFY"
  | "HINT_1"
  | "HINT_2"
  | "REDIRECT"
  | "REVEAL_SOLUTION";

export interface Checkpoints {
  initial_bounds: boolean;
  mid_sequence: boolean;
  boundary_updates: boolean;
  final_index: boolean;
  elements_inspected: boolean;
}

export interface TutorModelResponse {
  classification: Classification;
  checkpoints: Checkpoints;
  detected_misconception: string;
  action: TutorAction;
  tutor_message: string;
  summary_reason: string;
  next_step: string;
}

export interface ChatMessage {
  role: "learner" | "tutor";
  content: string;
  action?: TutorAction;
  turn: number;
  isFallback?: boolean;
  modelUsed?: string;
}

export interface SessionState {
  turnCount: number;
  hintsGiven: number;
  clarificationUsed: boolean;
  status: "IN_PROGRESS" | "COMPLETED";
  outcome?: UnderstandingLabel;
  summaryReason?: string;
  nextStep?: string;
  solutionRevealed: boolean;
  lastCheckpoints?: Checkpoints;
  history: ChatMessage[];
}

export interface ReferenceStep {
  iteration: number;
  low: number;
  high: number;
  mid: number;
  midValue: number;
  decision: string;
}

export interface ReferenceResult {
  target: number;
  foundIndex: number;
  middleElementsInspected: number;
  searchSuccessful: boolean;
}

export interface ReferenceSolution {
  practiceArray: readonly number[];
  targetValue: number;
  steps: readonly ReferenceStep[];
  result: ReferenceResult;
  explanation: string;
}

export interface TurnRequestPayload {
  message?: string;
  showSolution?: boolean;
}
