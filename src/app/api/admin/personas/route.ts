import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function isUniqueConstraintError(error: unknown) {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
    );
}

export async function POST(request: Request) {
    try {
        const body = (await request.json()) as {
            name?: unknown;
            description?: unknown;
            openingLine?: unknown;
            behavioralRules?: unknown;
            primarySkills?: unknown;
        };

        const name = typeof body.name === "string" ? body.name.trim() : "";
        const description =
            typeof body.description === "string" ? body.description.trim() : "";
        const openingLine =
            typeof body.openingLine === "string" ? body.openingLine.trim() : "";
        const behavioralRules =
            typeof body.behavioralRules === "string" ? body.behavioralRules.trim() : "";
        const primarySkills =
            typeof body.primarySkills === "string" ? body.primarySkills.trim() : "";

        if (!name) {
            return NextResponse.json({ error: "Name is required" }, { status: 400 });
        }

        if (!description) {
            return NextResponse.json(
                { error: "Description is required" },
                { status: 400 }
            );
        }

        if (!openingLine) {
            return NextResponse.json(
                { error: "Opening line is required" },
                { status: 400 }
            );
        }

        if (!behavioralRules) {
            return NextResponse.json(
                { error: "Behavioral rules are required" },
                { status: 400 }
            );
        }

        const persona = await prisma.persona.create({
            data: {
                name,
                description,
                openingLine,
                behavioralRules,
                primarySkills: primarySkills || null,
                isActive: true,
            },
            include: {
                scenarios: true,
            },
        });

        return NextResponse.json(persona, { status: 201 });
    } catch (error) {
        console.error("Failed to create persona:", error);

        if (isUniqueConstraintError(error)) {
            return NextResponse.json(
                { error: "A persona with that name already exists" },
                { status: 409 }
            );
        }

        return NextResponse.json(
            { error: "Failed to create persona" },
            { status: 500 }
        );
    }
}