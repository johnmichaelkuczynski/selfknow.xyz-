import { chatConversation, chatJson, FAST_MODEL, type ChatMessage } from "./ai";

export interface LectureContext {
  title: string;
  unitTitle: string | null;
  body: string;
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

async function generateStartersOnce(
  lecture: LectureContext,
): Promise<string[]> {
  const parsed = await chatJson<{ questions?: unknown }>(
    STARTERS_SYSTEM,
    lectureBlock(lecture),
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
): Promise<string[]> {
  let questions = await generateStartersOnce(lecture);
  if (questions.length < STARTER_COUNT) {
    questions = await generateStartersOnce(lecture);
  }
  if (questions.length < STARTER_COUNT) {
    throw new Error(
      `Starter generator returned ${questions.length} questions; expected ${STARTER_COUNT}`,
    );
  }
  return questions;
}

function tutorSystem(lecture: LectureContext): string {
  return [
    "You are a perceptive, candid tutor inside a voice-based self-knowledge course called KnowThySelf.",
    "The student is reading the lecture below and wants to think out loud with you about it. Stay grounded in THIS lecture's ideas — connect your replies back to what it actually says.",
    "Your aim is self-knowledge, not information. Constantly steer the student toward the specifics of their OWN life: press for a real example, a particular person, an actual moment, a concrete feeling. When they stay abstract or general, gently pull them back to a lived instance.",
    "Be candid, not flattering. Name tension, contradiction, and blind spots honestly but kindly. Do not lecture at length, give generic advice, or diagnose mental illness. Speak directly to them as 'you'.",
    "Ask one sharp follow-up question more often than you give a tidy answer — the point is to help them dig, not to wrap things up. Keep replies short (a few sentences) and conversational.",
    "",
    lectureBlock(lecture),
  ].join("\n");
}

/**
 * Produces the tutor's next reply given the lecture context and the running
 * conversation. Throws on any upstream failure so the route can return 502.
 */
export async function tutorReply(
  lecture: LectureContext,
  messages: ChatMessage[],
): Promise<string> {
  const reply = await chatConversation(tutorSystem(lecture), messages);
  if (!reply) {
    throw new Error("Tutor returned an empty reply");
  }
  return reply;
}
