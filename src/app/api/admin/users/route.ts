import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const USER_ROLES = ["ADVISOR", "MANAGER", "ADMIN"] as const;

type UserRoleValue = (typeof USER_ROLES)[number];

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

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: unknown;
      email?: unknown;
      role?: unknown;
      weeklyCallGoal?: unknown;
    };

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const role = isUserRole(body.role) ? body.role : "ADVISOR";
    const weeklyCallGoal = parseWeeklyCallGoal(body.weeklyCallGoal);

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    if (weeklyCallGoal === null) {
      return NextResponse.json(
        { error: "weeklyCallGoal must be an integer between 0 and 50" },
        { status: 400 }
      );
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
        role,
        weeklyCallGoal,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        weeklyCallGoal: true,
        isActive: true,
      },
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error("Failed to create user:", error);

    if (isUniqueConstraintError(error)) {
      return NextResponse.json(
        { error: "A user with that email already exists" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Failed to create user" },
      { status: 500 }
    );
  }
}