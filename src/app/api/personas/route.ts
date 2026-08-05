import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get("includeInactive") === "true";

    const personas = await prisma.persona.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: {
        name: "asc",
      },
      include: {
        scenarios: {
          where: includeInactive ? undefined : { isActive: true },
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });

    return NextResponse.json(personas);
  } catch (error) {
    console.error("Failed to fetch personas:", error);

    return NextResponse.json(
        { error: "Failed to fetch personas" },
        { status: 500 }
    );
  }
}