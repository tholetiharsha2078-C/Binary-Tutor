import { NextResponse } from "next/server";
import { createInitialSession, signSession } from "@/lib/sessionToken";

export async function POST() {
  const state = createInitialSession();
  const sessionToken = signSession(state);
  return NextResponse.json({ sessionToken, state });
}
