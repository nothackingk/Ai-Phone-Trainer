import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{
    userId: string;
  }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { userId } = await context.params;

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    const advisor = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!advisor) {
      return NextResponse.json(
        { error: "Advisor not found" },
        { status: 404 }
      );
    }

    const sessions = await prisma.trainingSession.findMany({
      where: { userId },
      orderBy: {
        startedAt: "desc",
      },
      include: {
        user: true,
        persona: true,
        scenario: true,
        scorecardResult: {
          include: {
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

    return NextResponse.json({ advisor, sessions });
  } catch (error) {
    console.error("Failed to fetch advisor admin results:", error);

    return NextResponse.json(
      { error: "Failed to fetch advisor admin results" },
      { status: 500 }
    );
  }
}