import { NextResponse } from "next/server";
import { sendGoogleChatMessage } from "@/lib/reports/googleChat";
import { formatWeeklyReportForGoogleChat } from "@/lib/reports/weeklyReport";
import { hasValidWeeklyReportSecret } from "@/lib/reports/weeklyReportAuth";
import { generatePreviousWeekReport } from "@/lib/reports/weeklyReportService";

export async function POST(request: Request) {
  if (!hasValidWeeklyReportSecret(request)) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const report = await generatePreviousWeekReport();
    const message = formatWeeklyReportForGoogleChat(report);
    const googleChatResponse = await sendGoogleChatMessage(message);

    return NextResponse.json({
      success: true,
      report,
      message,
      googleChatResponse,
    });
  } catch (error) {
    console.error("Failed to send weekly report:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to send weekly report",
      },
      { status: 500 }
    );
  }
}
