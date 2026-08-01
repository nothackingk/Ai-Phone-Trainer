"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import NavBar from "@/components/NavBar";
import { getTurns, createAiReply, endSession, type Turn } from "@/lib/api";
import { getCurrentUser } from "@/lib/currentUser";

export default function CallPage() {
  const router = useRouter();
  const params = useParams<{ sessionId: string }>();
  const sessionId = params.sessionId;

  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [ending, setEnding] = useState(false);
  const [endError, setEndError] = useState("");
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const user = getCurrentUser();
    if (!user) {
      router.push("/");
      return;
    }
    let active = true;
    async function poll() {
      try {
        const data = await getTurns(sessionId);
        if (active) setTurns(data);
      } catch {
        if (active) setError("Could not load the transcript.");
      }
    }
    poll();
    const timer = setInterval(poll, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns.length]);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;
  
    setSending(true);
    setError("");
  
    try {
      setInput("");
  
      await createAiReply(sessionId, text);
  
      const data = await getTurns(sessionId);
      setTurns(data);
    } catch {
      setError("Could not send your message.");
    } finally {
      setSending(false);
    }
  }

  async function endCall() {
    setEnding(true);
    setEndError("");
    try {
      await endSession(sessionId);
    } catch {
      setEndError("Could not mark the session complete. Continuing to results.");
    }
    router.push(`/results/${sessionId}`);
  }

  const visibleTurns = turns.filter((t) => t.speaker !== "SYSTEM");

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <NavBar />
      <main className="flex-1 max-w-3xl w-full mx-auto p-6 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-[var(--jb-charcoal)]">Training Call In Progress</h1>
            <p className="text-xs text-slate-500">
              You are the advisor. The AI customer replies will appear in the transcript.
            </p>
          </div>
          <button
            onClick={endCall}
            disabled={ending}
            className="bg-red-700 hover:bg-red-800 disabled:bg-slate-300 text-white text-sm font-medium px-4 py-2 rounded transition-colors"
          >
            {ending ? "Ending..." : "End Call"}
          </button>
        </div>

        {error && <p className="text-sm text-red-600 mb-2">{error}</p>}
        {endError && <p className="text-sm text-[var(--jb-blue)] mb-2">{endError}</p>}

        <div className="flex-1 bg-white rounded-lg shadow p-4 overflow-y-auto mb-4 min-h-[380px] max-h-[480px]">
          {visibleTurns.length === 0 && (
            <p className="text-sm text-slate-400 text-center mt-10">
              The call has started. Greet the customer to begin.
            </p>
          )}
          <ul className="space-y-3">
            {visibleTurns.map((turn) => {
              const isAdvisor = turn.speaker === "ADVISOR";
              return (
                <li key={turn.id} className={`flex ${isAdvisor ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[75%] rounded-lg px-4 py-2 text-sm ${
                      isAdvisor
                        ? "bg-[var(--jb-navy)] text-white"
                        : "bg-slate-200 text-[var(--jb-charcoal)]"
                    }`}
                  >
                    <p className="text-[10px] uppercase tracking-wide opacity-70 mb-1">
                      {isAdvisor ? "You" : "Customer"}
                    </p>
                    <p>{turn.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <div ref={bottomRef} />
        </div>

        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Type what you would say to the customer"
            className="flex-1 border border-slate-300 rounded px-4 py-2 text-sm focus:outline-none focus:border-[var(--jb-blue)]"
          />
          <button
            onClick={send}
            disabled={sending || !input.trim()}
            className="bg-[var(--jb-navy)] hover:opacity-90 disabled:bg-slate-300 text-white text-sm font-medium px-5 py-2 rounded transition-opacity"
          >
            {sending ? "Sending..." : "Send"}
          </button>
        </div>
      </main>
    </div>
  );
}
