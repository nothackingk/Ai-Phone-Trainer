import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { evaluateTranscript } from "@/lib/scorecard/aiEvaluator";
import { getActiveScorecardTemplate } from "@/lib/scorecard/scorecardService";
import { saveScorecardResult } from "@/lib/scorecard/saveScorecardResult";
import type { ScorecardServiceResponse, Speaker } from "@/types/training";

type RouteContext = {
  params: Promise<{
    sessionId: string;
  }>;
};

function formatSpeaker(speaker: Speaker) {
  if (speaker === "ADVISOR") {
    return "ADVISOR";
  }

  if (speaker === "AI_CUSTOMER") {
    return "CUSTOMER";
  }

  return "SYSTEM";
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const { sessionId } = await context.params;

    if (!sessionId) {
      return NextResponse.json(
        { error: "sessionId is required" },
        { status: 400 }
      );
    }

    const session = await prisma.trainingSession.findUnique({
      where: { id: sessionId },
      include: {
        conversationTurns: {
          orderBy: {
            sequence: "asc",
          },
        },
      },
    });

    if (!session) {
      return NextResponse.json(
        { error: "Training session not found" },
        { status: 404 }
      );
    }

    if (session.conversationTurns.length === 0) {
      return NextResponse.json(
        { error: "Cannot score a session with no transcript turns" },
        { status: 400 }
      );
    }

    const template = await getActiveScorecardTemplate();

    if (!template) {
      return NextResponse.json(
        { error: "No active scorecard template found" },
        { status: 404 }
      );
    }

    const transcript = session.conversationTurns
      .map((turn) => `${formatSpeaker(turn.speaker)}: ${turn.text}`)
      .join("\n\n");

    const evaluation = await evaluateTranscript(transcript, template);

    const scorecardBody = {
      ...evaluation,
      sessionId,
      scorecardTemplateId: template.id,
    } as ScorecardServiceResponse;

    if (
      !Array.isArray(scorecardBody.criteria) ||
      scorecardBody.criteria.length === 0
    ) {
      return NextResponse.json(
        { error: "AI scorecard response did not include criteria" },
        { status: 500 }
      );
    }

    const savedResult = await saveScorecardResult(sessionId, scorecardBody);

    return NextResponse.json(savedResult, { status: 201 });
  } catch (error) {
    console.error("Failed to evaluate scorecard:", error);

    return NextResponse.json(
      {
        error: "Failed to evaluate scorecard",
        details: String(error),
      },
      { status: 500 }
    );
  }
}