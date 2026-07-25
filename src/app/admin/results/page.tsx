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

function preview(text?: string | null, fallback = "No summary yet") {
  if (!text) return fallback;
  return text.length > 120 ? `${text.slice(0, 120)}...` : text;
}

export default function AdminResultsPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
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

  const stats = useMemo(() => {
    const completed = sessions.filter((session) => session.status === "COMPLETED");
    const scored = sessions.filter((session) => session.scorecardResult);

    const averageScore =
      scored.length > 0
        ? Math.round(
            scored.reduce(
              (sum, session) => sum + (session.scorecardResult?.totalScore ?? 0),
              0
            ) / scored.length
          )
        : null;

    const maxScore = scored[0]?.scorecardResult?.maxScore ?? null;

    return {
      total: sessions.length,
      completed: completed.length,
      scored: scored.length,
      averageScore,
      maxScore,
    };
  }, [sessions]);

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

        <div className="grid gap-4 md:grid-cols-4 mb-6">
          <div className="bg-white rounded-lg shadow p-5">
            <p className="text-xs uppercase tracking-wide text-slate-400 mb-1">
              Total Sessions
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
              Average Score
            </p>
            <p className="text-2xl font-bold text-slate-900">
              {stats.averageScore !== null
                ? `${stats.averageScore}/${stats.maxScore}`
                : "N/A"}
            </p>
          </div>
        </div>

        {loading && <p className="text-sm text-slate-500">Loading...</p>}

        {error && <p className="text-sm text-red-600">{error}</p>}

        {!loading && sessions.length === 0 && !error && (
          <p className="text-sm text-slate-500">No training sessions yet.</p>
        )}

        {!loading && sessions.length > 0 && (
          <div className="bg-white rounded-lg shadow overflow-hidden">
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
                  {sessions.map((session) => (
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
          Note: this is the first admin/reporting foundation view. Authentication,
          role restrictions, filters, and deeper advisor reporting will be handled
          in later work.
        </p>
      </main>
    </div>
  );
}