import { GoogleGenAI } from "@google/genai";
import { buildSystemPrompt, buildTurnPrompt, TUTOR_RESPONSE_SCHEMA } from "./prompts";
import type {
  Checkpoints,
  Classification,
  SessionState,
  TutorAction,
  TutorModelResponse,
} from "./types";

export const MODEL_FALLBACK_CHAIN = [
  "gemma-4-31b-it",
  "gemma-4-26b-a4b-it",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
] as const;

const PER_MODEL_TIMEOUT_MS = 8_000;
const TOTAL_CASCADE_DEADLINE_MS = 26_000;

const VALID_CLASSIFICATIONS: ReadonlySet<Classification> = new Set([
  "CORRECT",
  "PARTIAL",
  "INCORRECT",
  "UNCLEAR",
  "OFF_TOPIC",
  "PROMPT_INJECTION",
  "SHOW_SOLUTION",
]);

const VALID_ACTIONS: ReadonlySet<TutorAction> = new Set([
  "COMPLETE_SOLVED",
  "CLARIFY",
  "HINT_1",
  "HINT_2",
  "REDIRECT",
  "REVEAL_SOLUTION",
]);

export class ProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderError";
  }
}

function stripMarkdownFences(text: string): string {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }
  return trimmed;
}

function extractOutermostJsonObject(text: string): string {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("No JSON object found in model output");
  }
  return text.slice(start, end + 1);
}

function isValidCheckpoints(value: unknown): value is Checkpoints {
  if (typeof value !== "object" || value === null) return false;
  const cp = value as Record<string, unknown>;
  return (
    typeof cp.initial_bounds === "boolean" &&
    typeof cp.mid_sequence === "boolean" &&
    typeof cp.boundary_updates === "boolean" &&
    typeof cp.final_index === "boolean" &&
    typeof cp.elements_inspected === "boolean"
  );
}

export function extractAndValidateJson(rawText: string): TutorModelResponse {
  if (typeof rawText !== "string" || !rawText.trim()) {
    throw new Error("Empty model response");
  }

  const unfenced = stripMarkdownFences(rawText);
  const jsonSlice = extractOutermostJsonObject(unfenced);
  const parsed = JSON.parse(jsonSlice) as Record<string, unknown>;

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    typeof parsed.classification !== "string" ||
    !VALID_CLASSIFICATIONS.has(parsed.classification as Classification) ||
    !isValidCheckpoints(parsed.checkpoints) ||
    typeof parsed.detected_misconception !== "string" ||
    typeof parsed.action !== "string" ||
    !VALID_ACTIONS.has(parsed.action as TutorAction) ||
    typeof parsed.tutor_message !== "string" ||
    typeof parsed.summary_reason !== "string" ||
    typeof parsed.next_step !== "string"
  ) {
    throw new Error("Model JSON failed schema validation");
  }

  return {
    classification: parsed.classification as Classification,
    checkpoints: parsed.checkpoints,
    detected_misconception: parsed.detected_misconception,
    action: parsed.action as TutorAction,
    tutor_message: parsed.tutor_message,
    summary_reason: parsed.summary_reason,
    next_step: parsed.next_step,
  };
}

function getErrorCode(err: unknown): string | number {
  if (typeof err === "object" && err !== null) {
    const record = err as Record<string, unknown>;
    if (typeof record.status === "number") return record.status;
    if (typeof record.code === "string" || typeof record.code === "number") {
      return record.code;
    }
    if (record.name === "AbortError") return "TIMEOUT";
  }
  if (err instanceof Error && err.message.toLowerCase().includes("timeout")) {
    return "TIMEOUT";
  }
  return "UNKNOWN_ERROR";
}

function getSafeErrorSummary(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.replace(/key=[^&\s]+/gi, "key=[REDACTED]").slice(0, 180);
}

function isSchemaUnsupported400(err: unknown, modelId: string): boolean {
  if (!modelId.startsWith("gemma")) return false;
  const code = getErrorCode(err);
  const msg = err instanceof Error ? err.message.toLowerCase() : "";
  const is400 = code === 400 || msg.includes("400") || msg.includes("invalid_argument");
  if (!is400) return false;
  return (
    msg.includes("schema") ||
    msg.includes("responsemimetype") ||
    msg.includes("response_mime_type") ||
    msg.includes("json") ||
    msg.includes("structured") ||
    msg.includes("developer instruction") ||
    msg.includes("system instruction")
  );
}

async function generateWithTimeout(
  ai: GoogleGenAI,
  model: string,
  systemPrompt: string,
  turnPrompt: string,
  useStructuredJson: boolean,
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const config: Record<string, unknown> = {
      temperature: 0.2,
      abortSignal: controller.signal,
    };

    let contents = turnPrompt;
    if (useStructuredJson) {
      config.systemInstruction = systemPrompt;
      config.responseMimeType = "application/json";
      config.responseSchema = TUTOR_RESPONSE_SCHEMA;
    } else {
      contents = `${systemPrompt}\n\n---\n\n${turnPrompt}`;
    }

    const result = await ai.models.generateContent({
      model,
      contents,
      config,
    });

    return result.text ?? "";
  } finally {
    clearTimeout(timer);
  }
}

export async function callTutorModelCascade(
  state: SessionState,
  learnerInput: string,
  allowedActions: readonly TutorAction[]
): Promise<{ response: TutorModelResponse; modelUsed: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ProviderError("GEMINI_API_KEY is not configured");
  }

  const ai = new GoogleGenAI({ apiKey });
  const systemPrompt = buildSystemPrompt();
  const turnPrompt = buildTurnPrompt(state, learnerInput, allowedActions);
  const cascadeStart = Date.now();

  for (const modelId of MODEL_FALLBACK_CHAIN) {
    const elapsed = Date.now() - cascadeStart;
    const remainingTotal = TOTAL_CASCADE_DEADLINE_MS - elapsed;
    if (remainingTotal <= 0) {
      break;
    }

    const attemptTimeout = Math.min(PER_MODEL_TIMEOUT_MS, remainingTotal);

    try {
      const rawText = await generateWithTimeout(
        ai,
        modelId,
        systemPrompt,
        turnPrompt,
        true,
        attemptTimeout
      );
      const parsed = extractAndValidateJson(rawText);
      return { response: parsed, modelUsed: modelId };
    } catch (err) {
      if (isSchemaUnsupported400(err, modelId)) {
        const retryRemaining = TOTAL_CASCADE_DEADLINE_MS - (Date.now() - cascadeStart);
        if (retryRemaining > 0) {
          try {
            const rawRetry = await generateWithTimeout(
              ai,
              modelId,
              systemPrompt,
              turnPrompt,
              false,
              Math.min(PER_MODEL_TIMEOUT_MS, retryRemaining)
            );
            const parsedRetry = extractAndValidateJson(rawRetry);
            return { response: parsedRetry, modelUsed: modelId };
          } catch (retryErr) {
            console.warn(
              `[geminiClient] model=${modelId} prompt-only retry failed code=${getErrorCode(retryErr)} msg=${getSafeErrorSummary(retryErr)}`
            );
            continue;
          }
        }
      }

      console.warn(
        `[geminiClient] model=${modelId} failed code=${getErrorCode(err)} msg=${getSafeErrorSummary(err)}`
      );
    }
  }

  throw new ProviderError("All models in the fallback cascade failed");
}
