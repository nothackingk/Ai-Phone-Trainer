"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import NavBar from "@/components/NavBar";
import { getPersonas, createSession, type Persona, type Scenario } from "@/lib/api";
import { getCurrentUser } from "@/lib/currentUser";

export default function TrainPage() {
  const router = useRouter();
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [selectedPersona, setSelectedPersona] = useState<Persona | null>(null);
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const user = getCurrentUser();
    if (!user) {
      router.push("/");
      return;
    }
    getPersonas()
      .then((all) => setPersonas(all.filter((p) => p.isActive !== false)))
      .catch(() => setError("Could not load personas."))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function pickPersona(p: Persona) {
    setSelectedPersona(p);
    const scenarios = (p.scenarios ?? []).filter((s) => s.isActive !== false);
    setSelectedScenario(scenarios.length === 1 ? scenarios[0] : null);
  }

  async function startCall() {
    const user = getCurrentUser();
    if (!user || !selectedPersona || !selectedScenario) return;
    setStarting(true);
    setError("");
    try {
      const session = await createSession({
        userId: user.id,
        personaId: selectedPersona.id,
        scenarioId: selectedScenario.id,
        channel: "BROWSER",
      });
      router.push(`/call/${session.id}`);
    } catch {
      setError("Could not start the session. Check the API and try again.");
      setStarting(false);
    }
  }

  const scenarios = (selectedPersona?.scenarios ?? []).filter((s) => s.isActive !== false);

  return (
    <div className="min-h-screen bg-slate-100">
      <NavBar />
      <main className="max-w-3xl mx-auto p-6">
        <h1 className="text-2xl font-bold text-[#3b3a39] mb-2">Start a Training Call</h1>
        <p className="text-sm text-slate-500 mb-6">
          Choose a customer persona. The AI will play this customer on an inbound call.
        </p>

        {loading && <p className="text-sm text-slate-500">Loading personas...</p>}
        {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {personas.map((p) => (
            <button
              key={p.id}
              onClick={() => pickPersona(p)}
              className={`text-left bg-white rounded-lg shadow p-5 border-2 transition ${
                selectedPersona?.id === p.id
                  ? "border-[#002f6b] bg-blue-50"
                  : "border-transparent hover:border-[#5c7bb1]"
              }`}
            >
              <h2 className="font-semibold text-[#3b3a39] mb-1">{p.name}</h2>
              <p className="text-sm text-slate-500">{p.description}</p>
            </button>
          ))}
        </div>

        {!loading && personas.length === 0 && !error && (
          <p className="text-sm text-slate-500 mb-6">
            No personas found. Check that the seed data has been loaded.
          </p>
        )}

        {selectedPersona && (
          <section className="bg-white rounded-lg shadow p-5 mb-6">
            <h2 className="font-semibold text-[#3b3a39] mb-3">Choose a Scenario</h2>
            {scenarios.length === 0 && (
              <p className="text-sm text-slate-500">
                No scenarios found for this persona. The personas route may need to include
                scenarios.
              </p>
            )}
            <div className="space-y-2">
              {scenarios.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedScenario(s)}
                  className={`w-full text-left px-4 py-3 rounded border transition ${
                    selectedScenario?.id === s.id
                      ? "border-[#002f6b] bg-blue-50"
                      : "border-slate-200 hover:border-[#5c7bb1]"
                  }`}
                >
                  <p className="text-sm font-medium text-[#3b3a39]">{s.title}</p>
                  <p className="text-xs text-slate-500">
                    {[s.vehicle, s.concern, s.difficulty].filter(Boolean).join(" | ")}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}

        <button
          onClick={startCall}
          disabled={!selectedPersona || !selectedScenario || starting}
          className="bg-[#002f6b] hover:bg-[#003d8a] disabled:bg-slate-300 text-white font-medium px-6 py-2 rounded transition-colors"
        >
          {starting ? "Starting..." : "Begin Call"}
        </button>
      </main>
    </div>
  );
}
