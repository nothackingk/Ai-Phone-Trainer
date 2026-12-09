import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteContext = {
    params: Promise<{
        personaId: string;
    }>;
};

export async function POST(request: Request, context: RouteContext) {
    try {
        const { personaId } = await context.params;

        if (!personaId) {
            return NextResponse.json(
                { error: "personaId is required" },
                { status: 400 }
            );
        }

        const persona = await prisma.persona.findUnique({
            where: { id: personaId },
        });

        if (!persona) {
            return NextResponse.json({ error: "Persona not found" }, { status: 404 });
        }

        const body = (await request.json()) as {
            title?: unknown;
            vehicle?: unknown;
            concern?: unknown;
            difficulty?: unknown;
            promptNotes?: unknown;
        };

        const title = typeof body.title === "string" ? body.title.trim() : "";
        const vehicle = typeof body.vehicle === "string" ? body.vehicle.trim() : "";
        const concern = typeof body.concern === "string" ? body.concern.trim() : "";
        const difficulty =
            typeof body.difficulty === "string" ? body.difficulty.trim() : "";
        const promptNotes =
            typeof body.promptNotes === "string" ? body.promptNotes.trim() : "";

        if (!title) {
            return NextResponse.json({ error: "Title is required" }, { status: 400 });
        }

        const scenario = await prisma.scenario.create({
            data: {
                personaId,
                title,
                type: "INBOUND",
                vehicle: vehicle || null,
                concern: concern || null,
                difficulty: difficulty || null,
                promptNotes: promptNotes || null,
                isActive: true,
            },
        });

        return NextResponse.json(scenario, { status: 201 });
    } catch (error) {
        console.error("Failed to create scenario:", error);

        return NextResponse.json(
            { error: "Failed to create scenario" },
            { status: 500 }
        );
    }
}