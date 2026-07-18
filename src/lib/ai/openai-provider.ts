import OpenAI from "openai";
import { buildMessages } from "./prompts";
import type { ConversationTurnRecord, PersonaWithScenarios, ScenarioRecord } from "./types";

/**
 * Dedicated error type so callers can tell "OpenAI failed" apart from
 * other kinds of failures and respond appropriately (ex: a friendly
 * retry message instead of a generic 500).
 */
export class AIGenerationError extends Error {
    cause?: unknown;
    constructor(message: string, cause?: unknown) {
        super(message);
        this.name = "AIGenerationError";
        this.cause = cause;
    }
}

// Instantiated once per server process, not per request.
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export type GenerateReplyParams = {
    persona: PersonaWithScenarios;
    scenario: ScenarioRecord;
    transcript: ConversationTurnRecord[];
    advisorMessage: string;
};

/**
 * Calls OpenAI to generate the AI customer's next line, given the
 * persona, the specific scenario, the transcript so far, and the
 * advisor's newest message.
 *
 * This is the function in the codebase that talks to OpenAI
 * Swapping models or even
 * swapping providers later means editing this file, not the callers.
 */
export async function generateCustomerReply({
                                                persona,
                                                scenario,
                                                transcript,
                                                advisorMessage,
                                            }: GenerateReplyParams): Promise<string> {
    const { system, messages } = buildMessages(persona, scenario, transcript, advisorMessage);

    try {
        const completion = await client.chat.completions.create({
            model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
            temperature: 0.8, // some warmth/variance — this is a "person," not a lookup
            max_tokens: 300, // keep replies phone-call-length, not essays
            messages: [{ role: "system", content: system }, ...messages],
        });

        const reply = completion.choices[0]?.message?.content?.trim();

        if (!reply) {
            throw new Error("OpenAI returned an empty response");
        }

        return reply;
    } catch (err) {
        console.error("[generateCustomerReply] OpenAI call failed:", err);
        throw new AIGenerationError("Failed to generate AI customer reply", err);
    }
}