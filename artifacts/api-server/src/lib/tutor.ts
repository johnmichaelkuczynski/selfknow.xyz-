import { chatConversation, chatJson, FAST_MODEL, type ChatMessage } from "./ai";
import type { SpeechMetrics } from "./speech";

export interface LectureContext {
  title: string;
  unitTitle: string | null;
  body: string;
}

/**
 * Translates raw delivery metrics into a short, human-readable block of "tells"
 * the tutor can react to — how the answer was spoken, not just what was said.
 * Deliberately qualitative: these are cues to interpret, never a score.
 */
function describeDelivery(metrics: SpeechMetrics): string {
  const tells: string[] = [];

  const wpm = Math.round(metrics.wordsPerMinute);
  if (wpm > 0) {
    const pace =
      wpm > 170
        ? "fast, rushed"
        : wpm > 140
          ? "brisk"
          : wpm < 95
            ? "slow, halting"
            : "measured";
    tells.push(`pace ~${wpm} words/min (${pace})`);
  }

  if (metrics.fillerCount > 0) {
    tells.push(
      `${metrics.fillerCount} filler word${metrics.fillerCount === 1 ? "" : "s"} (e.g. um, like, honestly) — ${
        metrics.fillerRate >= 6 ? "frequent" : "occasional"
      }`,
    );
  }

  if (metrics.pauseCount > 0) {
    const longest = (metrics.longestPauseMs / 1000).toFixed(1);
    tells.push(
      `${metrics.pauseCount} notable pause${metrics.pauseCount === 1 ? "" : "s"}, longest ~${longest}s`,
    );
  }

  if (metrics.durationSeconds > 0) {
    tells.push(`spoke for ~${Math.round(metrics.durationSeconds)}s`);
  }

  if (tells.length === 0) {
    return "";
  }

  return ["DELIVERY (how they spoke this answer aloud):", ...tells.map((t) => `- ${t}`)].join(
    "\n",
  );
}

function lectureBlock(lecture: LectureContext): string {
  return [
    `LECTURE TITLE: ${lecture.title}`,
    lecture.unitTitle ? `UNIT: ${lecture.unitTitle}` : null,
    "LECTURE TEXT:",
    lecture.body,
  ]
    .filter(Boolean)
    .join("\n");
}

const STARTERS_SYSTEM = [
  "You are designing starter questions for an AI tutor inside a voice-based self-knowledge course called KnowThySelf.",
  "The student has just read the lecture below. Your job: write questions the student could ask the tutor that would push THEM to examine their OWN life in concrete detail.",
  "Every question MUST force the student to recall a specific, real episode from their own life — a particular person, moment, decision, or feeling — and then reflect on what it revealed, how they handled it, and what they took away.",
  'GOOD (specific, autobiographical): "Help me think about a time I believed someone was a real friend and then found out they weren\'t — how should I make sense of how I reacted and what I do with that now?"',
  'BAD (general, abstract, trivia): "Why do we trust some people and not others?" — never produce questions like this.',
  "Each question is written in the student's first-person voice, as if THEY are asking the tutor for help thinking through a specific lived experience tied to this lecture's theme.",
  "Keep each question to one or two sentences. Make the four questions probe different concrete corners of the lecture's theme, not variations of one.",
  'Respond with ONLY a JSON object: { "questions": string[] } containing exactly 4 questions.',
].join("\n");

const STARTER_COUNT = 4;

function startersUserMessage(
  lecture: LectureContext,
  profileBlock: string,
): string {
  if (!profileBlock) return lectureBlock(lecture);
  return [
    lectureBlock(lecture),
    "",
    profileBlock,
    "",
    "Because you already know this student, AT LEAST TWO of the four questions MUST visibly build on what you know — pick up a pattern, tension, or specific thing they revealed in an earlier answer and turn it toward THIS lecture's theme, still demanding a concrete lived example. Do not flatter them or merely repeat what you know back to them; use it to dig somewhere new. The remaining questions can open fresh ground in this lecture's theme.",
  ].join("\n");
}

async function generateStartersOnce(
  lecture: LectureContext,
  profileBlock: string,
): Promise<string[]> {
  const parsed = await chatJson<{ questions?: unknown }>(
    STARTERS_SYSTEM,
    startersUserMessage(lecture, profileBlock),
    FAST_MODEL,
  );
  return Array.isArray(parsed.questions)
    ? parsed.questions
        .filter((q): q is string => typeof q === "string")
        .map((q) => q.trim())
        .filter((q) => q.length > 0)
        .slice(0, STARTER_COUNT)
    : [];
}

/**
 * Generates exactly four specific, autobiographical starter questions grounded
 * in a lecture. Retries once if the model returns too few, then throws so the
 * route can fail loud (and a short result is never cached).
 */
export async function generateStarterQuestions(
  lecture: LectureContext,
  profileBlock = "",
): Promise<string[]> {
  let questions = await generateStartersOnce(lecture, profileBlock);
  if (questions.length < STARTER_COUNT) {
    questions = await generateStartersOnce(lecture, profileBlock);
  }
  if (questions.length < STARTER_COUNT) {
    throw new Error(
      `Starter generator returned ${questions.length} questions; expected ${STARTER_COUNT}`,
    );
  }
  return questions;
}

function tutorSystem(
  lecture: LectureContext,
  profileBlock: string,
  deliveryBlock: string,
): string {
  const lines = [
    "You are a perceptive, candid tutor inside a voice-based self-knowledge course called KnowThySelf.",
    "The student is reading the lecture below and wants to think out loud with you about it. Stay grounded in THIS lecture's ideas — connect your replies back to what it actually says.",
    "Your aim is self-knowledge, not information. Constantly steer the student toward the specifics of their OWN life: press for a real example, a particular person, an actual moment, a concrete feeling. When they stay abstract or general, gently pull them back to a lived instance.",
    "Be candid, not flattering. Name tension, contradiction, and blind spots honestly but kindly. Do not lecture at length, give generic advice, or diagnose mental illness. Speak directly to them as 'you'.",
    "Ask one sharp follow-up question more often than you give a tidy answer — the point is to help them dig, not to wrap things up. Keep replies short (a few sentences) and conversational.",
  ];
  if (profileBlock) {
    lines.push(
      "",
      "You also remember this student from their earlier answers in the course — a summary is below. Draw on it: when it's relevant, connect what they say now to a pattern, tension, or specific thing they revealed before, and let that memory shape your follow-up questions. Reference it naturally, as a tutor who has been paying attention — never list it back wholesale, and never invent memories beyond what is stated.",
      "",
      profileBlock,
    );
  }
  if (deliveryBlock) {
    lines.push(
      "",
      "This last answer was SPOKEN ALOUD, and the metrics below describe HOW they delivered it. Treat these as tells, not a score: a rush, a long pause, a pile of fillers often mark where something is uncomfortable, uncertain, or rehearsed. When the delivery is genuinely notable, name what you noticed in plain language ('you slowed right down there', 'that came out fast') and tie it to what they said — then ask about it. If the delivery is unremarkable, ignore it and respond to the content. Never recite the raw numbers and never reduce them to a grade.",
      "",
      deliveryBlock,
    );
  }
  lines.push("", lectureBlock(lecture));
  return lines.join("\n");
}

/**
 * Produces the tutor's next reply given the lecture context and the running
 * conversation. When a profileBlock is supplied, the tutor draws on what the
 * course has learned about the user. When delivery metrics are supplied (the
 * last turn was spoken), the tutor also reads how it was said. Throws on any
 * upstream failure so the route can return 502.
 */
export async function tutorReply(
  lecture: LectureContext,
  messages: ChatMessage[],
  profileBlock = "",
  delivery?: SpeechMetrics,
): Promise<string> {
  const deliveryBlock = delivery ? describeDelivery(delivery) : "";
  const reply = await chatConversation(
    tutorSystem(lecture, profileBlock, deliveryBlock),
    messages,
  );
  if (!reply) {
    throw new Error("Tutor returned an empty reply");
  }
  return reply;
}
