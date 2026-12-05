import { NextResponse } from "next/server";
import { REFERENCE_SOLUTION } from "@/lib/conceptCard";
import { verifySession, signSession } from "@/lib/sessionToken";
import { processTurn, SessionCompletedError } from "@/lib/tutorEngine";

export const maxDuration = 30;

interface TurnBody {
  sessionToken?: unknown;
  message?: unknown;
  showSolution?: unknown;
}

export async function POST(request: Request) {
  let body: TurnBody;
  try {
    body = (await request.json()) as TurnBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  if (typeof body?.sessionToken !== "string") {
    return NextResponse.json(
      { error: "Missing or invalid sessionToken." },
      { status: 400 }
    );
  }

  const sessionState = verifySession(body.sessionToken);
  if (!sessionState) {
    return NextResponse.json(
      { error: "Invalid or tampered sessionToken." },
      { status: 400 }
    );
  }

  try {
    const result = await processTurn(sessionState, {
      message: typeof body.message === "string" ? body.message : undefined,
      showSolution: body.showSolution === true,
    });

    const nextToken = signSession(result.state);
    return NextResponse.json({
      sessionToken: nextToken,
      state: result.state,
      isFallback: result.isFallback,
      modelUsed: result.modelUsed,
      ...(result.state.solutionRevealed
        ? { referenceSolution: REFERENCE_SOLUTION }
        : {}),
    });
  } catch (err) {
    if (err instanceof SessionCompletedError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return NextResponse.json(
      { error: "Unable to process tutor turn." },
      { status: 500 }
    );
  }
}
