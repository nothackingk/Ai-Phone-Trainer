import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  AIGenerationError,
  generateCustomerReply,
} from "@/lib/ai/openai-provider";
import type { ConversationTurnRecord } from "@/lib/ai/types";

type RouteContext = {
  params: Promise<{
    sessionId: string;
  }>;
};

type ReplyRequest = {
  advisorMessage: string;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { sessionId } = await context.params;
    const body = (await request.json()) as ReplyRequest;
    const advisorMessage = body.advisorMessage?.trim();

    if (!sessionId) {
      return NextResponse.json(
        { error: "sessionId is required" },
        { status: 400 }
      );
    }

    if (!advisorMessage) {
      return NextResponse.json(
        { error: "advisorMessage is required" },
        { status: 400 }
      );
    }

    const session = await prisma.trainingSession.findUnique({
      where: { id: sessionId },
      include: {
        persona: {
          include: {
            scenarios: true,
          },
        },
        scenario: true,
      },
    });

    if (!session) {
      return NextResponse.json(
        { error: "Session not found" },
        { status: 404 }
      );
    }

    const existingTurns = await prisma.conversationTurn.findMany({
      where: { sessionId },
      orderBy: { sequence: "asc" },
    });

    const transcript: ConversationTurnRecord[] = existingTurns.map((turn) => ({
      speaker: turn.speaker,
      text: turn.text,
      sequence: turn.sequence,
    }));

    const nextSequence = (existingTurns.at(-1)?.sequence ?? 0) + 1;

    await prisma.conversationTurn.create({
      data: {
        sessionId,
        speaker: "ADVISOR",
        text: advisorMessage,
        sequence: nextSequence,
      },
    });

    const reply = await generateCustomerReply({
      persona: session.persona,
      scenario: session.scenario,
      transcript,
      advisorMessage,
    });

    await prisma.conversationTurn.create({
      data: {
        sessionId,
        speaker: "AI_CUSTOMER",
        text: reply,
        sequence: nextSequence + 1,
      },
    });

    return NextResponse.json({ reply }, { status: 201 });
  } catch (error) {
    if (error instanceof AIGenerationError) {
      return NextResponse.json(
        { error: "The AI customer is temporarily unavailable. Please try again." },
        { status: 502 }
      );
    }

    console.error("Failed to generate AI reply:", error);

    return NextResponse.json(
      { error: "Failed to generate AI reply" },
      { status: 500 }
    );
  }
}