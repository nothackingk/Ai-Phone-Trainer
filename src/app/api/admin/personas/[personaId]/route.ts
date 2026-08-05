import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteContext = {
    params: Promise<{
        personaId: string;
    }>;
};

function isUniqueConstraintError(error: unknown) {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
    );
}

export async function PATCH(request: Request, context: RouteContext) {
    try {
        const { personaId } = await context.params;

        if (!personaId) {
            return NextResponse.json(
                { error: "personaId is required" },
                { status: 400 }
            );
        }

        const body = (await request.json()) as {
            name?: unknown;
            description?: unknown;
            openingLine?: unknown;
            behavioralRules?: unknown;
            primarySkills?: unknown;
            isActive?: unknown;
        };

        const data: {
            name?: string;
            description?: string;
            openingLine?: string;
            behavioralRules?: string;
            primarySkills?: string | null;
            isActive?: boolean;
        } = {};

        if ("name" in body) {
            const name = typeof body.name === "string" ? body.name.trim() : "";

            if (!name) {
                return NextResponse.json({ error: "Name is required" }, { status: 400 });
            }

            data.name = name;
        }

        if ("description" in body) {
            const description =
                typeof body.description === "string" ? body.description.trim() : "";

            if (!description) {
                return NextResponse.json(
                    { error: "Description is required" },
                    { status: 400 }
                );
            }

            data.description = description;
        }

        if ("openingLine" in body) {
            const openingLine =
                typeof body.openingLine === "string" ? body.openingLine.trim() : "";

            if (!openingLine) {
                return NextResponse.json(
                    { error: "Opening line is required" },
                    { status: 400 }
                );
            }

            data.openingLine = openingLine;
        }

        if ("behavioralRules" in body) {
            const behavioralRules =
                typeof body.behavioralRules === "string" ? body.behavioralRules.trim() : "";

            if (!behavioralRules) {
                return NextResponse.json(
                    { error: "Behavioral rules are required" },
                    { status: 400 }
                );
            }

            data.behavioralRules = behavioralRules;
        }

        if ("primarySkills" in body) {
            data.primarySkills =
                typeof body.primarySkills === "string" && body.primarySkills.trim()
                    ? body.primarySkills.trim()
                    : null;
        }

        if ("isActive" in body) {
            if (typeof body.isActive !== "boolean") {
                return NextResponse.json(
                    { error: "isActive must be true or false" },
                    { status: 400 }
                );
            }

            data.isActive = body.isActive;
        }

        const persona = await prisma.persona.update({
            where: { id: personaId },
            data,
            include: {
                scenarios: true,
            },
        });

        return NextResponse.json(persona);
    } catch (error) {
        console.error("Failed to update persona:", error);

        if (isUniqueConstraintError(error)) {
            return NextResponse.json(
                { error: "A persona with that name already exists" },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { error: "Failed to update persona" },
            { status: 500 }
        );
    }
}