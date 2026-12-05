import { GoogleGenAI, type Content } from "@google/genai";
import { NextResponse } from "next/server";
import { MODEL_FALLBACK_CHAIN } from "@/lib/geminiClient";

export const maxDuration = 30;

const PER_MODEL_TIMEOUT_MS = 10_000;
const TOTAL_CASCADE_DEADLINE_MS = 26_000;
const MAX_HISTORY_TURNS = 12;
const MAX_LATEST_MESSAGE_LENGTH = 2000;

const OPEN_AI_SYSTEM_PROMPT =
  "You are Go Binary's Open AI assistant — a clear, accurate, and helpful general-purpose AI assistant. Answer any question directly using well-structured plain text or Markdown. Be concise, accurate, and helpful.";

interface IncomingMessage {
  role?: unknown;
  content?: unknown;
}

interface OpenChatBody {
  messages?: unknown;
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

function isSystemInstruction400(err: unknown, modelId: string): boolean {
  if (!modelId.startsWith("gemma")) return false;
  if (getErrorCode(err) !== 400) return false;
  const msg = err instanceof Error ? err.message.toLowerCase() : "";
  return (
    msg.includes("system") ||
    msg.includes("instruction") ||
    msg.includes("developer")
  );
}

function foldSystemPromptIntoContents(contents: Content[]): Content[] {
  const cloned = contents.map((c) => ({
    role: c.role,
    parts: c.parts ? c.parts.map((p) => ({ ...p })) : [],
  }));
  const firstUserIdx = cloned.findIndex((c) => c.role === "user");
  const prefix = `${OPEN_AI_SYSTEM_PROMPT}\n\n`;

  if (firstUserIdx !== -1 && cloned[firstUserIdx]?.parts?.[0]) {
    const firstPart = cloned[firstUserIdx].parts[0] as { text?: string };
    firstPart.text = `${prefix}${firstPart.text ?? ""}`;
    return cloned;
  }

  return [{ role: "user", parts: [{ text: prefix }] }, ...cloned];
}

async function generateOpenReply(
  ai: GoogleGenAI,
  model: string,
  contents: Content[],
  useSystemInstruction: boolean,
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const config: Record<string, unknown> = {
      temperature: 0.4,
      abortSignal: controller.signal,
    };

    if (useSystemInstruction) {
      config.systemInstruction = OPEN_AI_SYSTEM_PROMPT;
    }

    const result = await ai.models.generateContent({
      model,
      contents: useSystemInstruction
        ? contents
        : foldSystemPromptIntoContents(contents),
      config,
    });

    const text = result.text?.trim() ?? "";
    if (!text) {
      throw new Error("Empty model reply");
    }
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  let body: OpenChatBody;
  try {
    body = (await request.json()) as OpenChatBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  if (!Array.isArray(body?.messages) || body.messages.length === 0) {
    return NextResponse.json(
      { error: "messages must be a non-empty array." },
      { status: 400 }
    );
  }

  const normalized: Array<{ role: "user" | "assistant"; content: string }> = [];
  for (const item of body.messages as IncomingMessage[]) {
    if (
      typeof item !== "object" ||
      item === null ||
      (item.role !== "user" && item.role !== "assistant") ||
      typeof item.content !== "string"
    ) {
      return NextResponse.json(
        { error: "Each message must have role ('user' | 'assistant') and string content." },
        { status: 400 }
      );
    }
    normalized.push({
      role: item.role,
      content: item.content.trim(),
    });
  }

  const latest = normalized[normalized.length - 1];
  if (!latest || latest.role !== "user" || latest.content.length === 0) {
    return NextResponse.json(
      { error: "Latest message must be a non-empty user message." },
      { status: 400 }
    );
  }

  // Cap latest message at 2000 chars and history to last 12 turns
  normalized[normalized.length - 1] = {
    role: "user",
    content: latest.content.slice(0, MAX_LATEST_MESSAGE_LENGTH),
  };
  const cappedMessages = normalized
    .filter((m) => m.content.length > 0)
    .slice(-MAX_HISTORY_TURNS);

  const contents: Content[] = cappedMessages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "AI service is temporarily unavailable." },
      { status: 503 }
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const cascadeStart = Date.now();

  for (const modelId of MODEL_FALLBACK_CHAIN) {
    const remainingTotal = TOTAL_CASCADE_DEADLINE_MS - (Date.now() - cascadeStart);
    if (remainingTotal <= 0) {
      break;
    }

    const attemptTimeout = Math.min(PER_MODEL_TIMEOUT_MS, remainingTotal);

    try {
      const reply = await generateOpenReply(
        ai,
        modelId,
        contents,
        true,
        attemptTimeout
      );
      return NextResponse.json({ reply, modelUsed: modelId });
    } catch (err) {
      if (isSystemInstruction400(err, modelId)) {
        const retryRemaining =
          TOTAL_CASCADE_DEADLINE_MS - (Date.now() - cascadeStart);
        if (retryRemaining > 0) {
          try {
            const replyRetry = await generateOpenReply(
              ai,
              modelId,
              contents,
              false,
              Math.min(PER_MODEL_TIMEOUT_MS, retryRemaining)
            );
            return NextResponse.json({ reply: replyRetry, modelUsed: modelId });
          } catch (retryErr) {
            console.warn(
              `[open-chat] model=${modelId} folded-system retry failed code=${getErrorCode(retryErr)}`
            );
            continue;
          }
        }
      }

      console.warn(
        `[open-chat] model=${modelId} failed code=${getErrorCode(err)}`
      );
    }
  }

  return NextResponse.json(
    {
      error:
        "All AI providers are temporarily busy. Please try again in a moment.",
    },
    { status: 503 }
  );
}
