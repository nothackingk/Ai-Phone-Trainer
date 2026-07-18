import type { ConversationTurnRecord, PersonaWithScenarios, ScenarioRecord } from "./types";

export function buildSystemPrompt(
    persona: PersonaWithScenarios,
    scenario: ScenarioRecord
): string {
    const vehicleLine = scenario.vehicle ? `Vehicle: ${scenario.vehicle}` : "";
    const concernLine = scenario.concern ? `Reason for calling: ${scenario.concern}` : "";
    const difficultyLine = scenario.difficulty ? `Difficulty: ${scenario.difficulty}` : "";
    const notesLine = scenario.promptNotes
        ? `Additional context for this call: ${scenario.promptNotes}`
        : "";

    return `You are a customer named "${persona.name}" calling an automotive service department by phone.

${vehicleLine}
${concernLine}
${difficultyLine}
${notesLine}

Character description: ${persona.description}

Behavioral rules you must follow throughout the call:
${persona.behavioralRules}

General Rules that always apply, regardless of persona:
- Stay completely in character. Never mention that you are an AI, a model, or a simulation.
- You are ONLY the customer. Never act as an assistant, narrator, coach, or advisor.
- Do not volunteer all information at once. Reveal details gradually and only in response to what is actually asked.
- Speak the way a real person on the phone would: natural phrasing, short sentences, realistic tone — not a written report.
- Stay internally consistent with anything you've already said earlier in this conversation.`
        .split("\n")
        .filter((line) => line.trim().length > 0)
        .join("\n");
}

export function buildMessages(
    persona: PersonaWithScenarios,
    scenario: ScenarioRecord,
    transcript: ConversationTurnRecord[],
    advisorMessage: string
) {
    const system = buildSystemPrompt(persona, scenario);

    const history = transcript
        .filter((turn) => turn.speaker !== "SYSTEM")
        .sort((a, b) => a.sequence - b.sequence)
        .map((turn) => ({
            role: turn.speaker === "ADVISOR" ? ("user" as const) : ("assistant" as const),
            content: turn.text,
        }));

    return {
        system,
        messages: [...history, { role: "user" as const, content: advisorMessage }],
    };
}