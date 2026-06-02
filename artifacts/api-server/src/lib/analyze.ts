import { chatJson } from "./ai";
import type { SpeechMetrics } from "./speech";

export interface AnalysisResult {
  headline: string;
  interpretation: string;
  observations: string[];
}

export interface AnalyzeInput {
  mode: "spoken" | "written";
  promptText: string;
  transcriptOrText: string;
  metrics?: SpeechMetrics | null;
}

function toStringArray(value: unknown, max = 6): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim())
    .filter((v) => v.length > 0)
    .slice(0, max);
}

function buildUserMessage(input: AnalyzeInput): string {
  const parts: string[] = [];
  parts.push(`PROMPT THEY WERE ASKED:\n${input.promptText}`);

  if (input.mode === "spoken" && input.metrics) {
    const m = input.metrics;
    parts.push(
      [
        "DELIVERY SIGNALS (measured from the audio — read these as TELLS, not as a score):",
        `- duration: ${m.durationSeconds}s`,
        `- words: ${m.wordCount}`,
        `- pace: ${m.wordsPerMinute} words/min (relaxed conversation ~110-160; rushing runs higher)`,
        `- filler words: ${m.fillerCount} (${m.fillerRate} per 100 words)`,
        `- pauses over 0.6s: ${m.pauseCount}; longest pause: ${m.longestPauseMs}ms`,
        `- fluency proxy: ${m.fluencyScore}/100`,
        `- pace-variation proxy: ${m.vocalVarietyScore}/100`,
        "Interpret these: heavy fillers/long pauses can mark hesitation, avoidance, or live thinking; a fast clip can mark rehearsed confidence or nervous rushing; flat pacing can mark detachment or guardedness. Judge from the transcript which it is.",
      ].join("\n"),
    );
    parts.push(`TRANSCRIPT OF WHAT THEY SAID:\n${input.transcriptOrText}`);
  } else {
    parts.push(`WHAT THEY WROTE:\n${input.transcriptOrText}`);
  }

  return parts.join("\n\n");
}

const SYSTEM = [
  "You are a perceptive, candid analyst in a voice-based self-knowledge course called KnowThySelf.",
  "The speaker is answering personal, reflective prompts out loud. Your job is NOT to grade, praise, or coach delivery — it is to tell them something TRUE about themselves that they may not have said directly.",
  "Read BOTH the content (what they say) AND the manner (what they emphasize, rush past, circle back to, hedge on, over-explain, or avoid). For spoken answers, the delivery signals are evidence of where the discomfort or conviction lives.",
  "Be candid, not flattering. A useful read names tension, contradiction, and blind spots — gently but honestly. Do not soften everything into compliments. Do not be cruel or diagnose mental illness. Speak directly to them as 'you'.",
  "Ground every claim in something specific they actually said or how they said it. No generic horoscope lines that could apply to anyone.",
  "Respond with ONLY a JSON object with exactly these keys:",
  '{ "headline": string (one sharp sentence naming the core thing this answer reveals), "interpretation": string (3-5 sentences of candid reflected reading — what this answer suggests about how they think, what they value, what they protect, or where they are not quite level with themselves), "observations": string[] (3-5 short, concrete tells, each tied to specific words or delivery) }',
].join("\n");

/**
 * Analyzes a self-knowledge response with the OpenAI integration. Throws on any
 * upstream failure (API error, unparseable output) so the route can return a 502
 * instead of inventing a reading.
 */
export async function analyzeResponse(
  input: AnalyzeInput,
): Promise<AnalysisResult> {
  const parsed = await chatJson<{
    headline?: unknown;
    interpretation?: unknown;
    observations?: unknown;
  }>(SYSTEM, buildUserMessage(input));

  const interpretation =
    typeof parsed.interpretation === "string" &&
    parsed.interpretation.trim().length > 0
      ? parsed.interpretation.trim()
      : "";
  if (!interpretation) {
    throw new Error("Analyzer returned no interpretation");
  }

  const headline =
    typeof parsed.headline === "string" && parsed.headline.trim().length > 0
      ? parsed.headline.trim()
      : interpretation.split(/(?<=[.!?])\s/)[0]!.trim();

  return {
    headline,
    interpretation,
    observations: toStringArray(parsed.observations),
  };
}
