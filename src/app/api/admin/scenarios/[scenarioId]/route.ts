import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteContext = {
    params: Promise<{
        scenarioId: string;
    }>;
};

export async function PATCH(request: Request, context: RouteContext) {
    try {
        const { scenarioId } = await context.params;

        if (!scenarioId) {
            return NextResponse.json(
                { error: "scenarioId is required" },
                { status: 400 }
            );
        }

        const body = (await request.json()) as {
            title?: unknown;
            vehicle?: unknown;
            concern?: unknown;
            difficulty?: unknown;
            promptNotes?: unknown;
            isActive?: unknown;
        };

        const data: {
            title?: string;
            vehicle?: string | null;
            concern?: string | null;
            difficulty?: string | null;
            promptNotes?: string | null;
            isActive?: boolean;
        } = {};

        if ("title" in body) {
            const title = typeof body.title === "string" ? body.title.trim() : "";

            if (!title) {
                return NextResponse.json({ error: "Title is required" }, { status: 400 });
            }

            data.title = title;
        }

        if ("vehicle" in body) {
            data.vehicle =
                typeof body.vehicle === "string" && body.vehicle.trim()
                    ? body.vehicle.trim()
                    : null;
        }

        if ("concern" in body) {
            data.concern =
                typeof body.concern === "string" && body.concern.trim()
                    ? body.concern.trim()
                    : null;
        }

        if ("difficulty" in body) {
            data.difficulty =
                typeof body.difficulty === "string" && body.difficulty.trim()
                    ? body.difficulty.trim()
                    : null;
        }

        if ("promptNotes" in body) {
            data.promptNotes =
                typeof body.promptNotes === "string" && body.promptNotes.trim()
                    ? body.promptNotes.trim()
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

        const scenario = await prisma.scenario.update({
            where: { id: scenarioId },
            data,
        });

        return NextResponse.json(scenario);
    } catch (error) {
        console.error("Failed to update scenario:", error);

        return NextResponse.json(
            { error: "Failed to update scenario" },
            { status: 500 }
        );
    }
}