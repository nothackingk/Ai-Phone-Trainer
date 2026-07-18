import { NextResponse } from "next/server";
import { saveScorecardResult } from "@/lib/scorecard/scorecardClient";
import { mockScorecardResponse } from "@/lib/scorecard/mockScorecardResponse";

export async function GET() {
    try {
        const result = await saveScorecardResult(
            mockScorecardResponse.sessionId,
            mockScorecardResponse
        );

        return NextResponse.json(result);
    }

    catch (error) {
        console.error(error);
        return NextResponse.json(
            { error: "Failed to save scorecard", details: String(error) },
            { status: 500 }
        );
    }
}