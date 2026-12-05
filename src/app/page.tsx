"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import { OpenAiChat, type OpenAiMessage } from "@/components/OpenAiChat";
import { PracticeProblemCard } from "@/components/PracticeProblemCard";
import { SolutionVisualizer } from "@/components/SolutionVisualizer";
import { SummaryCard } from "@/components/SummaryCard";
import { TopBanner, type AppMode } from "@/components/TopBanner";
import { TutorChat } from "@/components/TutorChat";
import type { ReferenceSolution, SessionState } from "@/lib/types";

interface SessionApiResponse {
  sessionToken: string;
  state: SessionState;
}

interface TurnApiResponse {
  sessionToken: string;
  state: SessionState;
  isFallback: boolean;
  modelUsed: string;
  referenceSolution?: ReferenceSolution;
  error?: string;
}

interface OpenChatApiResponse {
  reply?: string;
  modelUsed?: string;
  error?: string;
}

const EMPTY_STATE: SessionState = {
  turnCount: 0,
  hintsGiven: 0,
  clarificationUsed: false,
  status: "IN_PROGRESS",
  solutionRevealed: false,
  history: [],
};

export default function HomePage() {
  const [mode, setMode] = useState<AppMode>("tutor");

  // Binary Tutor state (preserved when switching modes)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [sessionState, setSessionState] = useState<SessionState>(EMPTY_STATE);
  const [referenceSolution, setReferenceSolution] =
    useState<ReferenceSolution | null>(null);
  const [isFallback, setIsFallback] = useState(false);
  const [modelUsed, setModelUsed] = useState<string | null>(null);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Open AI state (isolated from Binary Tutor)
  const [openMessages, setOpenMessages] = useState<OpenAiMessage[]>([]);
  const [openInput, setOpenInput] = useState("");
  const [openLoading, setOpenLoading] = useState(false);
  const [openError, setOpenError] = useState<string | null>(null);

  const startNewRun = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSessionToken(null);
    setSessionState(EMPTY_STATE);
    setReferenceSolution(null);
    setIsFallback(false);
    setModelUsed(null);
    setInputText("");

    try {
      const res = await fetch("/api/session", { method: "POST" });
      if (!res.ok) {
        throw new Error("Could not initialize a new tutoring session.");
      }
      const data = (await res.json()) as SessionApiResponse;
      setSessionToken(data.sessionToken);
      setSessionState(data.state);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error while starting session."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function initSession() {
      try {
        const res = await fetch("/api/session", { method: "POST" });
        if (!res.ok) {
          throw new Error("Could not initialize a new tutoring session.");
        }
        const data = (await res.json()) as SessionApiResponse;
        if (!cancelled) {
          setSessionToken(data.sessionToken);
          setSessionState(data.state);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Network error while starting session."
          );
        }
      }
    }
    void initSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const sendTurn = async (payload: {
    message?: string;
    showSolution?: boolean;
  }) => {
    if (!sessionToken || loading || sessionState.status === "COMPLETED") {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionToken,
          ...payload,
        }),
      });

      const data = (await res.json()) as TurnApiResponse;
      if (!res.ok) {
        throw new Error(data.error || "Unable to submit your turn.");
      }

      setSessionToken(data.sessionToken);
      setSessionState(data.state);
      setIsFallback(data.isFallback);
      setModelUsed(data.modelUsed);

      if (data.referenceSolution) {
        setReferenceSolution(data.referenceSolution);
      }
      if (!payload.showSolution) {
        setInputText("");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Network error while communicating with the tutor."
      );
    } finally {
      setLoading(false);
    }
  };

  const sendOpenMessage = async () => {
    const trimmed = openInput.trim();
    if (!trimmed || openLoading) {
      return;
    }

    const userMsg: OpenAiMessage = { role: "user", content: trimmed };
    const nextMessages = [...openMessages, userMsg];

    setOpenMessages(nextMessages);
    setOpenInput("");
    setOpenLoading(true);
    setOpenError(null);

    try {
      const res = await fetch("/api/open-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = (await res.json()) as OpenChatApiResponse;
      if (!res.ok || !data.reply) {
        throw new Error(data.error || "Unable to get a response right now.");
      }

      setOpenMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply as string,
          modelUsed: data.modelUsed,
        },
      ]);
    } catch (err) {
      setOpenError(
        err instanceof Error
          ? err.message
          : "Network error while contacting Open AI."
      );
    } finally {
      setOpenLoading(false);
    }
  };

  const clearOpenAiChat = () => {
    setOpenMessages([]);
    setOpenInput("");
    setOpenError(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFB]">
      <TopBanner
        mode={mode}
        onModeChange={setMode}
        turnCount={sessionState.turnCount}
        hintsGiven={sessionState.hintsGiven}
        clarificationUsed={sessionState.clarificationUsed}
        isFallback={isFallback}
        modelUsed={modelUsed}
        loading={loading}
        onStartNewRun={() => void startNewRun()}
        openAiLoading={openLoading}
        onClearOpenAiChat={clearOpenAiChat}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        {mode === "tutor" ? (
          <>
            {error && (
              <div
                role="alert"
                className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-900 shadow-2xs"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle
                    className="h-4 w-4 shrink-0 text-red-600"
                    aria-hidden="true"
                  />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  aria-label="Dismiss error"
                  className="rounded-full p-1 text-red-700 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-red-600 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              {/* Left Column: Sticky Practice Problem & Concept Card */}
              <div className="lg:col-span-5">
                <PracticeProblemCard
                  lastCheckpoints={sessionState.lastCheckpoints}
                  hasAttempted={sessionState.turnCount > 0}
                />
              </div>

              {/* Right Column: Tutor Chat, Visualizer (on reveal), Summary Card (on completion) */}
              <div className="lg:col-span-7 space-y-6">
                <TutorChat
                  history={sessionState.history}
                  status={sessionState.status}
                  sessionToken={sessionToken}
                  loading={loading}
                  isFallback={isFallback}
                  inputText={inputText}
                  onInputChange={setInputText}
                  onSubmitAttempt={() => sendTurn({ message: inputText })}
                  onShowSolution={() => sendTurn({ showSolution: true })}
                />

                {sessionState.solutionRevealed && referenceSolution && (
                  <SolutionVisualizer referenceSolution={referenceSolution} />
                )}

                {sessionState.status === "COMPLETED" &&
                  sessionState.outcome && (
                    <SummaryCard
                      outcome={sessionState.outcome}
                      summaryReason={sessionState.summaryReason}
                      nextStep={sessionState.nextStep}
                      loading={loading}
                      onStartNewRun={() => void startNewRun()}
                    />
                  )}
              </div>
            </div>
          </>
        ) : (
          <OpenAiChat
            messages={openMessages}
            inputText={openInput}
            loading={openLoading}
            error={openError}
            onInputChange={setOpenInput}
            onSendMessage={sendOpenMessage}
            onDismissError={() => setOpenError(null)}
          />
        )}
      </main>
    </div>
  );
}
