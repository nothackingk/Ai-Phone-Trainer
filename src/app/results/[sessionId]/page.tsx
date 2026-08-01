"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import NavBar from "@/components/NavBar";
import {
  evaluateScorecard,
  getScorecard,
  type ScorecardResult,
} from "@/lib/api";
import { getCurrentUser } from "@/lib/currentUser";

export default function ResultsPage() {
  const router = useRouter();
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;

  const [scorecard, setScorecard] = useState<ScorecardResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const user = getCurrentUser();
    if (!user) {
      router.push("/");
      return;
    }

    let cancelled = false;

    async function loadScorecard() {
      try {
        const existingScorecard = await getScorecard(sessionId);

        if (cancelled) return;
        setScorecard(existingScorecard);
        setPending(false);
      } catch {
        try {
          const evaluatedScorecard = await evaluateScorecard(sessionId);

          if (cancelled) return;
          setScorecard(evaluatedScorecard);
          setPending(false);
        } catch {
          if (cancelled) return;
          setScorecard(null);
          setPending(true);
        }
      } finally {
        if (cancelled) return;
        setLoading(false);
      }
    }

    loadScorecard();

    return () => {
      cancelled = true;
    };
  }, [router, sessionId]);

  const handleCheckAgain = async () => {
    setLoading(true);
    setPending(false);

    try {
      const data = await evaluateScorecard(sessionId);
      setScorecard(data);
      setPending(false);
    } catch {
      setScorecard(null);
      setPending(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <NavBar />
      <main className="max-w-3xl mx-auto p-6">
        <h1 className="text-2xl font-bold text-[var(--jb-charcoal)] mb-6">Call Results</h1>

        {loading && <p className="text-sm text-slate-500">Scoring call...</p>}

        {!loading && pending && (
          <div className="bg-white rounded-lg shadow p-6 text-center">
            <p className="text-[var(--jb-charcoal)] font-medium mb-2">Scorecard not ready yet</p>
            <p className="text-sm text-slate-500 mb-4">
              This call has not been scored yet. Scoring runs after the call ends.
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={handleCheckAgain}
                className="bg-[var(--jb-navy)] hover:opacity-90 text-white text-sm font-medium px-4 py-2 rounded transition-opacity"
              >
                Check Again
              </button>
              <Link
                href="/dashboard"
                className="border border-slate-300 text-[var(--jb-charcoal)] text-sm font-medium px-4 py-2 rounded hover:bg-slate-50"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        )}

        {!loading && scorecard && (
          <>
            {/* Total Score */}
            <div className="bg-[var(--jb-navy)] rounded-lg shadow p-6 mb-6 text-center">
              <p className="text-xs uppercase tracking-wide text-blue-200 mb-1">Total Score</p>
              <p className="text-4xl font-bold text-white">
                {scorecard.totalScore}
                <span className="text-xl text-blue-300">/{scorecard.maxScore}</span>
              </p>
            </div>

            {scorecard.summary && (
              <section className="bg-white rounded-lg shadow p-6 mb-6">
                <h2 className="font-semibold text-[var(--jb-charcoal)] mb-2">Summary</h2>
                <p className="text-sm text-slate-600">{scorecard.summary}</p>
              </section>
            )}

            <section className="bg-white rounded-lg shadow p-6 mb-6">
              <h2 className="font-semibold text-[var(--jb-charcoal)] mb-4">Scores by Criterion</h2>
              <div className="space-y-4">
                {(scorecard.criterionResults ?? []).map((cr) => {
                  const max = cr.criterion?.maxScore ?? 5;
                  const pct = max ? (cr.score / max) * 100 : 0;

                  return (
                    <div key={cr.id}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium text-[var(--jb-charcoal)]">
                          {cr.criterion?.name ?? cr.criterionId}
                        </span>
                        <span className="text-slate-500">
                          {cr.score}/{max}
                        </span>
                      </div>
                      <div className="h-2 bg-slate-200 rounded mb-2">
                        <div className="h-2 bg-[var(--jb-blue)] rounded" style={{ width: `${pct}%` }} />
                      </div>
                      {cr.feedback && <p className="text-sm text-slate-600 mb-1">{cr.feedback}</p>}
                      {cr.evidence && (
                        <p className="text-xs text-slate-400 italic">&quot;{cr.evidence}&quot;</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {scorecard.actionPlan && (
              <section className="bg-white rounded-lg shadow p-6 mb-6">
                <h2 className="font-semibold text-[var(--jb-charcoal)] mb-3">Action Plan</h2>
                <p className="text-sm text-slate-600 whitespace-pre-line">{scorecard.actionPlan}</p>
              </section>
            )}

            <div className="flex gap-3">
              <Link
                href="/train"
                className="bg-[var(--jb-navy)] hover:opacity-90 text-white text-sm font-medium px-4 py-2 rounded transition-opacity"
              >
                Train Again
              </Link>
              <Link
                href="/dashboard"
                className="border border-slate-300 text-[var(--jb-charcoal)] text-sm font-medium px-4 py-2 rounded hover:bg-slate-50"
              >
                Back to Dashboard
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
