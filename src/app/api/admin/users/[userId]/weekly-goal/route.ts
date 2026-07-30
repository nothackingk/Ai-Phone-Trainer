import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{
    userId: string;
  }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { userId } = await context.params;

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    const body = (await request.json()) as { weeklyCallGoal?: unknown };
    const parsedGoal = Number(body.weeklyCallGoal);

    if (!Number.isInteger(parsedGoal) || parsedGoal < 0 || parsedGoal > 50) {
      return NextResponse.json(
        { error: "weeklyCallGoal must be an integer between 0 and 50" },
        { status: 400 }
      );
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { weeklyCallGoal: parsedGoal },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        weeklyCallGoal: true,
        isActive: true,
      },
    });

    return NextResponse.json(user);
  } catch (error) {
    console.error("Failed to update weekly call goal:", error);

    return NextResponse.json(
      { error: "Failed to update weekly call goal" },
      { status: 500 }
    );
  }
}
