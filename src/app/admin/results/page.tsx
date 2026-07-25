"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import NavBar from "@/components/NavBar";
import {
  getAdminResults,
  personaName,
  sessionDate,
  sessionTime,
  type Session,
} from "@/lib/api";
import { getCurrentUser } from "@/lib/currentUser";

type TimeFilter = "ALL" | "YESTERDAY" | "LAST_7_DAYS" | "LAST_30_DAYS" | "YTD";

const timeFilters: { label: string; value: TimeFilter }[] = [
  { label: "All Time", value: "ALL" },
  { label: "Yesterday", value: "YESTERDAY" },
  { label: "Last 7 Days", value: "LAST_7_DAYS" },
  { label: "Last 30 Days", value: "LAST_30_DAYS" },
  { label: "Year to Date", value: "YTD" },
];

function preview(text?: string | null, fallback = "No summary yet") {
  if (!text) return fallback;
  return text.length > 120 ? `${text.slice(0, 120)}...` : text;
}

function startOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function matchesTimeFilter(session: Session, filter: TimeFilter) {
  if (filter === "ALL") return true;

  const startedAt = new Date(session.startedAt);
  const now = new Date();
  const today = startOfDay(now);

  if (filter === "YESTERDAY") {
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    return startedAt >= yesterday && startedAt < today;
  }

  if (filter === "LAST_7_DAYS") {
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    return startedAt >= sevenDaysAgo;
  }

  if (filter === "LAST_30_DAYS") {
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    return startedAt >= thirtyDaysAgo;
  }

  if (filter === "YTD") {
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    return startedAt >= startOfYear;
  }

  return true;
}

function formatScorePercent(value: number | null) {
  if (value === null) return "N/A";
  return `${value}%`;
}

export default function AdminResultsPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<TimeFilter>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const user = getCurrentUser();

    if (!user) {
      router.push("/");
      return;
    }

    getAdminResults()
      .then((data) => {
        const sorted = [...data].sort((a, b) => sessionTime(b) - sessionTime(a));
        setSessions(sorted);
      })
      .catch(() => setError("Could not load admin results."))
      .finally(() => setLoading(false));
  }, [router]);

  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => matchesTimeFilter(session, selectedFilter));
  }, [sessions, selectedFilter]);

  const stats = useMemo(() => {
    const completed = filteredSessions.filter(
      (session) => session.status === "COMPLETED"
    );

    const scored = filteredSessions.filter((session) => session.scorecardResult);

    const averagePercent =
      scored.length > 0
        ? Math.round(
            scored.reduce((sum, session) => {
              const result = session.scorecardResult;
              if (!result || result.maxScore === 0) return sum;
              return sum + (result.totalScore / result.maxScore) * 100;
            }, 0) / scored.length
          )
        : null;

    return {
      total: filteredSessions.length,
      completed: completed.length,
      scored: scored.length,
      averagePercent,
    };
  }, [filteredSessions]);

  const advisorSummaries = useMemo(() => {
    const byAdvisor = new Map<
      string,
      {
        advisorId: string;
        advisorName: string;
        advisorEmail?: string;
        completedCalls: number;
        scoredCalls: number;
        scorePercentTotal: number;
        lastSessionTime: number;
        lastSessionLabel: string;
      }
    >();

    for (const session of filteredSessions) {
      const advisorId = session.user?.id ?? session.userId;
      const existing = byAdvisor.get(advisorId);

      const current = existing ?? {
        advisorId,
        advisorName: session.user?.name ?? "Unknown Advisor",
        advisorEmail: session.user?.email,
        completedCalls: 0,
        scoredCalls: 0,
        scorePercentTotal: 0,
        lastSessionTime: 0,
        lastSessionLabel: "",
      };

      if (session.status === "COMPLETED") {
        current.completedCalls += 1;
      }

      if (session.scorecardResult && session.scorecardResult.maxScore > 0) {
        current.scoredCalls += 1;
        current.scorePercentTotal +=
          (session.scorecardResult.totalScore / session.scorecardResult.maxScore) *
          100;
      }

      const currentSessionTime = sessionTime(session);
      if (currentSessionTime > current.lastSessionTime) {
        current.lastSessionTime = currentSessionTime;
        current.lastSessionLabel = sessionDate(session);
      }

      byAdvisor.set(advisorId, current);
    }

    return [...byAdvisor.values()]
      .map((advisor) => ({
        ...advisor,
        averagePercent:
          advisor.scoredCalls > 0
            ? Math.round(advisor.scorePercentTotal / advisor.scoredCalls)
            : null,
      }))
      .sort((a, b) => b.lastSessionTime - a.lastSessionTime);
  }, [filteredSessions]);

  return (
    <div className="min-h-screen bg-slate-100">
      <NavBar />

      <main className="max-w-6xl mx-auto p-6">
        <div className="mb-6">
          <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">
            Admin
          </p>
          <h1 className="text-2xl font-bold text-slate-900">
            Training Results
          </h1>
          <p className="text-sm text-slate-500 mt-2">
            Manager view for reviewing advisor training sessions, scorecards, and
            action-plan feedback.
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <p className="text-sm font-semibold text-slate-800 mb-3">
            Time Segment
          </p>
          <div className="flex flex-wrap gap-2">
            {timeFilters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setSelectedFilter(filter.value)}
                className={
                  selectedFilter === filter.value
                    ? "rounded-full bg-amber-500 px-4 py-2 text-sm font-medium text-white"
                    : "rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                }
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4 mb-6">
          <div className="bg-white rounded-lg shadow p-5">
            <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">
              Sessions
            </p>
            <p className="text-2xl font-bold text-slate-900">{stats.total}</p>
          </div>

          <div className="bg-white rounded-lg shadow p-5">
            <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">
              Completed
            </p>
            <p className="text-2xl font-bold text-slate-900">
              {stats.completed}
            </p>
          </div>

          <div className="bg-white rounded-lg shadow p-5">
            <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">
              Scored
            </p>
            <p className="text-2xl font-bold text-slate-900">{stats.scored}</p>
          </div>

          <div className="bg-white rounded-lg shadow p-5">
            <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">
              Group Average
            </p>
            <p className="text-2xl font-bold text-slate-900">
              {formatScorePercent(stats.averagePercent)}
            </p>
          </div>
        </div>

        <section className="bg-white rounded-lg shadow overflow-hidden mb-6">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-semibold text-slate-900">Advisor Summary</h2>
            <p className="text-sm text-slate-500 mt-1">
              Advisor performance for the selected time segment.
            </p>
          </div>

          {loading && (
            <p className="text-sm text-slate-500 px-5 py-4">Loading...</p>
          )}

          {error && <p className="text-sm text-red-600 px-5 py-4">{error}</p>}

          {!loading && advisorSummaries.length === 0 && !error && (
            <p className="text-sm text-slate-500 px-5 py-4">
              No advisor activity for this time segment.
            </p>
          )}

          {!loading && advisorSummaries.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Advisor
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Completed Calls
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Scored Calls
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Average Score
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Last Session
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {advisorSummaries.map((advisor) => (
                    <tr key={advisor.advisorId} className="hover:bg-slate-50">
                      <td className="px-4 py-4">
                      <Link
                        href={`/admin/advisors/${advisor.advisorId}`}
                        className="text-sm font-medium text-amber-600 hover:underline">
                        {advisor.advisorName}
                        </Link>
                        <p className="text-xs text-slate-400">
                          {advisor.advisorEmail}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-700">
                        {advisor.completedCalls}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-700">
                        {advisor.scoredCalls}
                      </td>
                      <td className="px-4 py-4 text-sm font-semibold text-slate-800">
                        {formatScorePercent(advisor.averagePercent)}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-500">
                        {advisor.lastSessionLabel || "N/A"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {!loading && filteredSessions.length === 0 && !error && (
          <p className="text-sm text-slate-500">No training sessions yet.</p>
        )}

        {!loading && filteredSessions.length > 0 && (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="font-semibold text-slate-900">Session Results</h2>
              <p className="text-sm text-slate-500 mt-1">
                Individual training sessions for the selected time segment.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Advisor
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Persona
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Scenario
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Date
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Score
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Summary
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredSessions.map((session) => (
                    <tr key={session.id} className="hover:bg-slate-50">
                      <td className="px-4 py-4 align-top">
                        <p className="text-sm font-medium text-slate-800">
                          {session.user?.name ?? "Unknown Advisor"}
                        </p>
                        <p className="text-xs text-slate-400">
                          {session.user?.email}
                        </p>
                      </td>

                      <td className="px-4 py-4 align-top text-sm text-slate-700">
                        {personaName(session)}
                      </td>

                      <td className="px-4 py-4 align-top">
                        <p className="text-sm text-slate-700">
                          {session.scenario?.title ?? "Scenario"}
                        </p>
                        {session.scenario?.vehicle && (
                          <p className="text-xs text-slate-400">
                            {session.scenario.vehicle}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4 align-top text-sm text-slate-500">
                        {sessionDate(session)}
                      </td>

                      <td className="px-4 py-4 align-top">
                        <span className="inline-flex rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
                          {session.status}
                        </span>
                      </td>

                      <td className="px-4 py-4 align-top text-sm font-semibold text-slate-800">
                        {session.scorecardResult
                          ? `${session.scorecardResult.totalScore}/${session.scorecardResult.maxScore}`
                          : "Not scored"}
                      </td>

                      <td className="px-4 py-4 align-top text-sm text-slate-600 max-w-xs">
                        {preview(session.scorecardResult?.summary)}
                      </td>

                      <td className="px-4 py-4 align-top">
                        <Link
                          href={`/results/${session.id}`}
                          className="text-sm font-medium text-amber-600 hover:underline"
                        >
                          View Results
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <p className="text-xs text-slate-400 mt-4">
          Note: this is an admin/reporting foundation view. Authentication, role
          restrictions, deeper advisor drilldowns, and report automation will be
          handled in later work.
        </p>
      </main>
    </div>
  );
}