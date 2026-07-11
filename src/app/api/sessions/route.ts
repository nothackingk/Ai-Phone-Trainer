import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { StartSessionRequest } from "@/types/training";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as StartSessionRequest;

    if (!body.userId || !body.personaId || !body.scenarioId) {
      return NextResponse.json(
        { error: "userId, personaId, and scenarioId are required" },
        { status: 400 }
      );
    }

    const session = await prisma.trainingSession.create({
      data: {
        userId: body.userId,
        personaId: body.personaId,
        scenarioId: body.scenarioId,
        channel: body.channel ?? "BROWSER",
      },
      include: {
        persona: true,
        scenario: true,
      },
    });

    return NextResponse.json(session, { status: 201 });
  } catch (error) {
    console.error("Failed to create training session:", error);

    return NextResponse.json(
      { error: "Failed to create training session" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const sessions = await prisma.trainingSession.findMany({
      orderBy: {
        startedAt: "desc",
      },
      include: {
        user: true,
        persona: true,
        scenario: true,
        scorecardResult: true,
      },
    });

    return NextResponse.json(sessions);
  } catch (error) {
    console.error("Failed to fetch training sessions:", error);

    return NextResponse.json(
      { error: "Failed to fetch training sessions" },
      { status: 500 }
    );
  }
}