import { NextResponse } from "next/server";
import { formatWeeklyReportForGoogleChat } from "@/lib/reports/weeklyReport";
import { hasValidWeeklyReportSecret } from "@/lib/reports/weeklyReportAuth";
import { generatePreviousWeekReport } from "@/lib/reports/weeklyReportService";

export async function GET(request: Request) {
  if (!hasValidWeeklyReportSecret(request)) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const report = await generatePreviousWeekReport();
    const message = formatWeeklyReportForGoogleChat(report);

    return NextResponse.json({
      report,
      message,
    });
  } catch (error) {
    console.error("Failed to preview weekly report:", error);

    return NextResponse.json(
      { error: "Failed to generate weekly report" },
      { status: 500 }
    );
  }
}
