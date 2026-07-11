import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ScorecardServiceResponse } from "@/types/training";

type RouteContext = {
  params: Promise<{
    sessionId: string;
  }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { sessionId } = await context.params;
    const body = (await request.json()) as ScorecardServiceResponse;

    if (!sessionId) {
      return NextResponse.json(
        { error: "sessionId is required" },
        { status: 400 }
      );
    }

    if (body.sessionId !== sessionId) {
      return NextResponse.json(
        { error: "sessionId in URL must match sessionId in request body" },
        { status: 400 }
      );
    }

    if (!body.scorecardTemplateId) {
      return NextResponse.json(
        { error: "scorecardTemplateId is required" },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.criteria) || body.criteria.length === 0) {
      return NextResponse.json(
        { error: "criteria must contain at least one score" },
        { status: 400 }
      );
    }

    const savedResult = await prisma.$transaction(async (tx) => {
      const existingResult = await tx.scorecardResult.findUnique({
        where: { sessionId },
      });

      if (existingResult) {
        await tx.scorecardCriterionResult.deleteMany({
          where: { resultId: existingResult.id },
        });

        return tx.scorecardResult.update({
          where: { sessionId },
          data: {
            templateId: body.scorecardTemplateId,
            totalScore: body.totalScore,
            maxScore: body.maxScore,
            summary: body.summary,
            actionPlan: body.actionPlan,
            rawAiResponse: JSON.parse(JSON.stringify(body)),
            criterionResults: {
              create: body.criteria.map((criterion) => ({
                criterionId: criterion.criterionId,
                score: criterion.score,
                feedback: criterion.feedback,
                evidence: criterion.evidence,
              })),
            },
          },
          include: {
            criterionResults: {
              include: {
                criterion: true,
              },
            },
          },
        });
      }

      return tx.scorecardResult.create({
        data: {
          sessionId,
          templateId: body.scorecardTemplateId,
          totalScore: body.totalScore,
          maxScore: body.maxScore,
          summary: body.summary,
          actionPlan: body.actionPlan,
          rawAiResponse: JSON.parse(JSON.stringify(body)),
          criterionResults: {
            create: body.criteria.map((criterion) => ({
              criterionId: criterion.criterionId,
              score: criterion.score,
              feedback: criterion.feedback,
              evidence: criterion.evidence,
            })),
          },
        },
        include: {
          criterionResults: {
            include: {
              criterion: true,
            },
          },
        },
      });
    });

    return NextResponse.json(savedResult, { status: 201 });
  } catch (error) {
    console.error("Failed to save scorecard result:", error);

    return NextResponse.json(
      { error: "Failed to save scorecard result" },
      { status: 500 }
    );
  }
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { sessionId } = await context.params;

    const result = await prisma.scorecardResult.findUnique({
      where: { sessionId },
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
    });

    if (!result) {
      return NextResponse.json(
        { error: "Scorecard result not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to fetch scorecard result:", error);

    return NextResponse.json(
      { error: "Failed to fetch scorecard result" },
      { status: 500 }
    );
  }
}