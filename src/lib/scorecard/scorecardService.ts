import { prisma } from "@/lib/prisma";

export async function getActiveScorecardTemplate() {
    const template = await prisma.scorecardTemplate.findFirst({
        where: {
            isActive: true,
        },
        include: {
            criteria: {
                where: {
                    isActive: true,
                },
                orderBy: {
                    sortOrder: "asc",
                },
            },
        },
    });

    return template;
}

export function formatCriteriaForPrompt(criteria) {
    return criteria.map((criterion) => {
        return `
        Criterion ID: ${criterion.id}
        Criterion: ${criterion.name}
        Description: ${criterion.description}
        Maximum Score: ${criterion.maxScore}
        `;
    }).join("\n");
}