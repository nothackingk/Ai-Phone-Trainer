import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const USER_ROLES = ["ADVISOR", "MANAGER", "ADMIN"] as const;

type UserRoleValue = (typeof USER_ROLES)[number];

type RouteContext = {
  params: Promise<{
    userId: string;
  }>;
};

function isUserRole(value: unknown): value is UserRoleValue {
  return typeof value === "string" && USER_ROLES.includes(value as UserRoleValue);
}

function parseWeeklyCallGoal(value: unknown) {
  const parsed = Number(value ?? 0);

  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 50) {
    return null;
  }

  return parsed;
}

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
    const { userId } = await context.params;

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    const body = (await request.json()) as {
      name?: unknown;
      email?: unknown;
      role?: unknown;
      weeklyCallGoal?: unknown;
      isActive?: unknown;
    };

    const data: {
      name?: string;
      email?: string;
      role?: UserRoleValue;
      weeklyCallGoal?: number;
      isActive?: boolean;
    } = {};

    if ("name" in body) {
      const name = typeof body.name === "string" ? body.name.trim() : "";

      if (!name) {
        return NextResponse.json({ error: "Name is required" }, { status: 400 });
      }

      data.name = name;
    }

    if ("email" in body) {
      const email = typeof body.email === "string" ? body.email.trim() : "";

      if (!email) {
        return NextResponse.json({ error: "Email is required" }, { status: 400 });
      }

      data.email = email;
    }

    if ("role" in body) {
      if (!isUserRole(body.role)) {
        return NextResponse.json({ error: "Invalid role" }, { status: 400 });
      }

      data.role = body.role;
    }

    if ("weeklyCallGoal" in body) {
      const weeklyCallGoal = parseWeeklyCallGoal(body.weeklyCallGoal);

      if (weeklyCallGoal === null) {
        return NextResponse.json(
          { error: "weeklyCallGoal must be an integer between 0 and 50" },
          { status: 400 }
        );
      }

      data.weeklyCallGoal = weeklyCallGoal;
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

    const user = await prisma.user.update({
      where: { id: userId },
      data,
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
    console.error("Failed to update user:", error);

    if (isUniqueConstraintError(error)) {
      return NextResponse.json(
        { error: "A user with that email already exists" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Failed to update user" },
      { status: 500 }
    );
  }
}