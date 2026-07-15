import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const allowedStatuses = ["IN_PROGRESS", "COMPLETED", "CANCELLED"] as const;

type PatchStatus = (typeof allowedStatuses)[number];

type RouteContext = {
  params: Promise<{
    sessionId: string;
  }>;
};

function isPatchStatus(value: unknown): value is PatchStatus {
  return (
    typeof value === "string" &&
    allowedStatuses.includes(value as PatchStatus)
  );
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { sessionId } = await context.params;

    const session = await prisma.trainingSession.findUnique({
      where: { id: sessionId },
      include: {
        user: true,
        persona: true,
        scenario: true,
        conversationTurns: {
          orderBy: {
            sequence: "asc",
          },
        },
        scorecardResult: {
          include: {
            template: true,
            criterionResults: {
              include: {
                criterion: true,
              },
              orderBy: {
                criterion: {
                  sortOrder: "asc",
                },
              },
            },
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

    return NextResponse.json(session);
  } catch (error) {
    console.error("Failed to fetch training session:", error);

    return NextResponse.json(
      { error: "Failed to fetch training session" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { sessionId } = await context.params;
    const body = (await request.json()) as { status?: unknown };

    if (!isPatchStatus(body.status)) {
      return NextResponse.json(
        { error: "status must be IN_PROGRESS, COMPLETED, or CANCELLED" },
        { status: 400 }
      );
    }

    const existingSession = await prisma.trainingSession.findUnique({
      where: { id: sessionId },
    });

    if (!existingSession) {
      return NextResponse.json(
        { error: "Training session not found" },
        { status: 404 }
      );
    }

    const data: {
      status: PatchStatus;
      endedAt?: Date | null;
    } = {
      status: body.status,
    };

    if (body.status === "COMPLETED" || body.status === "CANCELLED") {
      data.endedAt = existingSession.endedAt ?? new Date();
    }

    if (body.status === "IN_PROGRESS") {
      data.endedAt = null;
    }

    const updatedSession = await prisma.trainingSession.update({
      where: { id: sessionId },
      data,
      include: {
        user: true,
        persona: true,
        scenario: true,
        conversationTurns: {
          orderBy: {
            sequence: "asc",
          },
        },
        scorecardResult: true,
      },
    });

    return NextResponse.json(updatedSession);
  } catch (error) {
    console.error("Failed to update training session:", error);

    return NextResponse.json(
      { error: "Failed to update training session" },
      { status: 500 }
    );
  }
}