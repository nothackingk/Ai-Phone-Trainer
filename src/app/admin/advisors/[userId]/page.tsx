"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import NavBar from "@/components/NavBar";
import {
  getAdminAdvisorResults,
  personaName,
  sessionDate,
  sessionTime,
  type Session,
  type User,
} from "@/lib/api";
import { getCurrentUser } from "@/lib/currentUser";

function formatPercent(value: number | null) {
  if (value === null) return "N/A";
  return `${value}%`;
}

function preview(text?: string | null, fallback = "No action plan yet") {
  if (!text) return fallback;
  return text.length > 160 ? `${text.slice(0, 160)}...` : text;
}

export default function AdminAdvisorResultsPage() {
  const router = useRouter();
  const params = useParams<{ userId: string }>();
  const userId = params.userId;

  const [advisor, setAdvisor] = useState<User | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const user = getCurrentUser();

    if (!user) {
      router.push("/");
      return;
    }

    getAdminAdvisorResults(userId)
      .then((data) => {
        setAdvisor(data.advisor);
        setSessions([...data.sessions].sort((a, b) => sessionTime(b) - sessionTime(a)));
      })
      .catch(() => setError("Could not load advisor results."))
      .finally(() => setLoading(false));
  }, [router, userId]);

  const stats = useMemo(() => {
    const completed = sessions.filter((session) => session.status === "COMPLETED");
    const scored = sessions.filter((session) => session.scorecardResult);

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
      total: sessions.length,
      completed: completed.length,
      scored: scored.length,
      averagePercent,
    };
  }, [sessions]);

  const criterionSummaries = useMemo(() => {
    const byCriterion = new Map<
      string,
      {
        criterionId: string;
        name: string;
        scoredCount: number;
        scorePercentTotal: number;
        latestFeedback: string;
      }
    >();

    for (const session of sessions) {
      for (const criterionResult of session.scorecardResult?.criterionResults ?? []) {
        const maxScore = criterionResult.criterion?.maxScore ?? 5;
        const existing = byCriterion.get(criterionResult.criterionId);

        const current = existing ?? {
          criterionId: criterionResult.criterionId,
          name: criterionResult.criterion?.name ?? criterionResult.criterionId,
          scoredCount: 0,
          scorePercentTotal: 0,
          latestFeedback: "",
        };

        current.scoredCount += 1;

        if (maxScore > 0) {
          current.scorePercentTotal +=
            (criterionResult.score / maxScore) * 100;
        }

        if (!current.latestFeedback && criterionResult.feedback) {
          current.latestFeedback = criterionResult.feedback;
        }

        byCriterion.set(criterionResult.criterionId, current);
      }
    }

    return [...byCriterion.values()]
      .map((criterion) => ({
        ...criterion,
        averagePercent:
          criterion.scoredCount > 0
            ? Math.round(criterion.scorePercentTotal / criterion.scoredCount)
            : null,
      }))
      .sort((a, b) => {
        const aScore = a.averagePercent ?? 999;
        const bScore = b.averagePercent ?? 999;
        return aScore - bScore;
      });
  }, [sessions]);

  return (
    <div className="min-h-screen bg-slate-100">
      <NavBar />

      <main className="max-w-6xl mx-auto p-6">
        <div className="mb-6">
          <Link
            href="/admin/results"
            className="text-sm font-medium text-amber-600 hover:underline"
          >
            Back to Admin Results
          </Link>

          <p className="text-xs uppercase tracking-wide text-slate-400 mt-4 mb-1">
            Advisor Results
          </p>

          <h1 className="text-2xl font-bold text-slate-900">
            {advisor?.name ?? "Advisor"}
          </h1>

          {advisor?.email && (
            <p className="text-sm text-slate-500 mt-1">{advisor.email}</p>
          )}
        </div>

        {loading && <p className="text-sm text-slate-500">Loading...</p>}

        {error && <p className="text-sm text-red-600">{error}</p>}

        {!loading && !error && (
          <>
            <div className="grid gap-4 md:grid-cols-4 mb-6">
              <div className="bg-white rounded-lg shadow p-5">
                <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">
                  Sessions
                </p>
                <p className="text-2xl font-bold text-slate-900">
                  {stats.total}
                </p>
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
                <p className="text-2xl font-bold text-slate-900">
                  {stats.scored}
                </p>
              </div>

              <div className="bg-white rounded-lg shadow p-5">
                <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">
                  Average Score
                </p>
                <p className="text-2xl font-bold text-slate-900">
                  {formatPercent(stats.averagePercent)}
                </p>
              </div>
            </div>

            <section className="bg-white rounded-lg shadow overflow-hidden mb-6">
              <div className="px-5 py-4 border-b border-slate-200">
                <h2 className="font-semibold text-slate-900">
                  Scorecard Category Trends
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Lowest average categories appear first so managers can quickly
                  see where the advisor may need coaching.
                </p>
              </div>

              {criterionSummaries.length === 0 ? (
                <p className="text-sm text-slate-500 px-5 py-4">
                  No scorecard category data yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Category
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Avg. Score
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Scored Calls
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Recent Feedback
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {criterionSummaries.map((criterion) => (
                        <tr key={criterion.criterionId} className="hover:bg-slate-50">
                          <td className="px-4 py-4 text-sm font-medium text-slate-800">
                            {criterion.name}
                          </td>
                          <td className="px-4 py-4 text-sm font-semibold text-slate-800">
                            {formatPercent(criterion.averagePercent)}
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-700">
                            {criterion.scoredCount}
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-600 max-w-lg">
                            {criterion.latestFeedback || "No feedback yet"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="bg-white rounded-lg shadow overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200">
                <h2 className="font-semibold text-slate-900">
                  Individual Sessions
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Training sessions and scorecards for this advisor.
                </p>
              </div>

              {sessions.length === 0 ? (
                <p className="text-sm text-slate-500 px-5 py-4">
                  No training sessions for this advisor yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Date
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Persona
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Scenario
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Score
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Action Plan
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Action
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {sessions.map((session) => (
                        <tr key={session.id} className="hover:bg-slate-50">
                          <td className="px-4 py-4 align-top text-sm text-slate-500">
                            {sessionDate(session)}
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

                          <td className="px-4 py-4 align-top text-sm font-semibold text-slate-800">
                            {session.scorecardResult
                              ? `${session.scorecardResult.totalScore}/${session.scorecardResult.maxScore}`
                              : "Not scored"}
                          </td>

                          <td className="px-4 py-4 align-top text-sm text-slate-600 max-w-md">
                            {preview(session.scorecardResult?.actionPlan)}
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
              )}
            </section>

            <p className="text-xs text-slate-400 mt-4">
              Note: this advisor drilldown is a foundation view. Time filters,
              persona/situation struggle summaries, assigned weekly calls, and
              auth/role restrictions will be handled in later work.
            </p>
          </>
        )}
      </main>
    </div>
  );
}