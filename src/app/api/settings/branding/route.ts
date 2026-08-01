import { NextResponse } from "next/server";
import { readBranding, writeBranding, type BrandingSettings } from "@/lib/branding";

export async function GET() {
  return NextResponse.json(readBranding());
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as Partial<BrandingSettings>;
    const updated = writeBranding(body);
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Failed to save branding settings." }, { status: 500 });
  }
}
