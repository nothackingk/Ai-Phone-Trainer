import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const personas = await prisma.persona.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        name: "asc",
      },
      include: {
        scenarios: {
          where: {
            isActive: true,
          },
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