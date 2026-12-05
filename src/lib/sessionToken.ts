import crypto from "node:crypto";
import type { SessionState } from "./types";

const DEV_TEST_FALLBACK_SECRET = "binary-search-tutor-dev-test-fallback-secret-v1";

function resolveSigningSecret(): string {
  const explicitSecret = process.env.SESSION_SECRET?.trim();
  if (explicitSecret) {
    return explicitSecret;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey) {
    return crypto.createHash("sha256").update(apiKey, "utf8").digest("hex");
  }

  return DEV_TEST_FALLBACK_SECRET;
}

function computeSignature(payloadB64: string, secret: string): Buffer {
  return crypto.createHmac("sha256", secret).update(payloadB64, "utf8").digest();
}

export function createInitialSession(): SessionState {
  return {
    turnCount: 0,
    hintsGiven: 0,
    clarificationUsed: false,
    status: "IN_PROGRESS",
    solutionRevealed: false,
    history: [],
  };
}

export function signSession(state: SessionState): string {
  const payloadJson = JSON.stringify(state);
  const payloadB64 = Buffer.from(payloadJson, "utf8").toString("base64url");
  const secret = resolveSigningSecret();
  const signatureB64 = computeSignature(payloadB64, secret).toString("base64url");
  return `${payloadB64}.${signatureB64}`;
}

export function verifySession(token: string): SessionState | null {
  if (typeof token !== "string" || !token) {
    return null;
  }

  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0 || dotIndex !== token.lastIndexOf(".")) {
    return null;
  }

  const payloadB64 = token.slice(0, dotIndex);
  const sigB64 = token.slice(dotIndex + 1);
  if (!payloadB64 || !sigB64) {
    return null;
  }

  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(sigB64, "base64url");
  } catch {
    return null;
  }

  const expectedSig = computeSignature(payloadB64, resolveSigningSecret());
  if (providedSig.length !== expectedSig.length) {
    return null;
  }

  if (!crypto.timingSafeEqual(providedSig, expectedSig)) {
    return null;
  }

  try {
    const json = Buffer.from(payloadB64, "base64url").toString("utf8");
    const parsed = JSON.parse(json) as SessionState;
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof parsed.turnCount !== "number" ||
      typeof parsed.hintsGiven !== "number" ||
      typeof parsed.clarificationUsed !== "boolean" ||
      (parsed.status !== "IN_PROGRESS" && parsed.status !== "COMPLETED") ||
      typeof parsed.solutionRevealed !== "boolean" ||
      !Array.isArray(parsed.history)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
