import { prisma } from "@/lib/prisma";
import type { ScorecardServiceResponse } from "@/types/training";

export async function saveScorecardResult(
  sessionId: string,
  body: ScorecardServiceResponse
) {
  return prisma.$transaction(async (tx) => {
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
}