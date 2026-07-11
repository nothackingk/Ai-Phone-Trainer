import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Speaker, TranscriptTurnRequest } from "@/types/training";

const allowedSpeakers: Speaker[] = ["ADVISOR", "AI_CUSTOMER", "SYSTEM"];

type RouteContext = {
  params: Promise<{
    sessionId: string;
  }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { sessionId } = await context.params;
    const body = (await request.json()) as TranscriptTurnRequest;

    if (!sessionId) {
      return NextResponse.json(
        { error: "sessionId is required" },
        { status: 400 }
      );
    }

    if (!body.speaker || !allowedSpeakers.includes(body.speaker)) {
      return NextResponse.json(
        { error: "speaker must be ADVISOR, AI_CUSTOMER, or SYSTEM" },
        { status: 400 }
      );
    }

    if (!body.text || body.text.trim().length === 0) {
      return NextResponse.json(
        { error: "text is required" },
        { status: 400 }
      );
    }

    const latestTurn = await prisma.conversationTurn.findFirst({
      where: { sessionId },
      orderBy: { sequence: "desc" },
    });

    const nextSequence = latestTurn ? latestTurn.sequence + 1 : 1;

    const turn = await prisma.conversationTurn.create({
      data: {
        sessionId,
        speaker: body.speaker,
        text: body.text.trim(),
        sequence: nextSequence,
      },
    });

    return NextResponse.json(turn, { status: 201 });
  } catch (error) {
    console.error("Failed to create conversation turn:", error);

    return NextResponse.json(
      { error: "Failed to create conversation turn" },
      { status: 500 }
    );
  }
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { sessionId } = await context.params;

    const turns = await prisma.conversationTurn.findMany({
      where: { sessionId },
      orderBy: { sequence: "asc" },
    });

    return NextResponse.json(turns);
  } catch (error) {
    console.error("Failed to fetch conversation turns:", error);

    return NextResponse.json(
      { error: "Failed to fetch conversation turns" },
      { status: 500 }
    );
  }
}