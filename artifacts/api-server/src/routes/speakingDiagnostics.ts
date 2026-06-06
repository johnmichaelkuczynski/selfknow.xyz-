import { Router, type IRouter } from "express";
import { asc, eq, sql } from "drizzle-orm";
import {
  db,
  speakingTopicsTable,
  speakingLecturesTable,
  speakingAssignmentsTable,
  speakingPromptsTable,
  speakingAttemptsTable,
  speakingResponsesTable,
  speakingProfileTable,
} from "@workspace/db";
import { chatText, FAST_MODEL } from "../lib/ai";
import { gptzeroAiScore } from "../lib/detection";
import { analyzeResponse } from "../lib/analyze";
import { rebuildProfile } from "../lib/profile";

const router: IRouter = Router();

// The synthetic end-to-end run writes a throwaway attempt/response and a profile
// row. Scope them to a reserved id so the probe never touches a real user's data.
const DIAGNOSTIC_USER_ID = "__diagnostics__";

type Step = {
  name: string;
  ok: boolean;
  ms: number;
  detail?: string;
  error?: string;
};

async function run(
  name: string,
  fn: () => Promise<string | void>,
): Promise<Step> {
  const t0 = Date.now();
  try {
    const detail = await fn();
    return { name, ok: true, ms: Date.now() - t0, detail: detail ?? undefined };
  } catch (e) {
    const err = e instanceof Error ? e.message : String(e);
    return { name, ok: false, ms: Date.now() - t0, error: err };
  }
}

// ---------- Diagnostic 1: system checks ----------
router.get("/speaking/diagnostics/system", async (_req, res) => {
  const steps: Step[] = [];

  steps.push(
    await run("Environment: DATABASE_URL present", async () => {
      if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
      return "ok";
    }),
  );

  steps.push(
    await run("Environment: OpenAI integration configured", async () => {
      if (!process.env.OPENAI_API_KEY)
        throw new Error("OPENAI_API_KEY is not set");
      return process.env.OPENAI_BASE_URL
        ? "key + base URL present"
        : "key present";
    }),
  );

  steps.push(
    await run("Environment: ASSEMBLYAI_API_KEY present", async () => {
      if (!process.env.ASSEMBLYAI_API_KEY)
        throw new Error("ASSEMBLYAI_API_KEY is not set");
      return "ok";
    }),
  );

  steps.push(
    await run("Environment: GPTZERO_API_KEY present", async () => {
      if (!process.env.GPTZERO_API_KEY)
        throw new Error("GPTZERO_API_KEY is not set");
      return "ok";
    }),
  );

  steps.push(
    await run("Environment: object storage configured", async () => {
      if (!process.env.PRIVATE_OBJECT_DIR)
        throw new Error("PRIVATE_OBJECT_DIR is not set");
      return "ok";
    }),
  );

  steps.push(
    await run("Database: SELECT 1", async () => {
      const r = await db.execute(sql`select 1 as ok`);
      const ok = (r.rows[0] as { ok?: number } | undefined)?.ok;
      if (Number(ok) !== 1) throw new Error("unexpected result");
      return "round-trip ok";
    }),
  );

  steps.push(
    await run("Database: KnowThySelf course seeded", async () => {
      const t = await db.select().from(speakingTopicsTable);
      const l = await db.select().from(speakingLecturesTable);
      const a = await db.select().from(speakingAssignmentsTable);
      const p = await db.select().from(speakingPromptsTable);
      if (t.length < 29) throw new Error(`only ${t.length} topics`);
      if (l.length < 1) throw new Error("no lectures");
      if (a.length < 1) throw new Error("no assignments");
      if (p.length < 1) throw new Error("no prompts");
      return `${t.length} topics · ${l.length} lectures · ${a.length} assignments · ${p.length} prompts`;
    }),
  );

  steps.push(
    await run("OpenAI integration: chat completion (fast model)", async () => {
      const txt = await chatText(
        "You answer with a single word only.",
        "Reply with exactly the word PONG.",
        FAST_MODEL,
      );
      if (!txt) throw new Error("empty completion");
      return `responded (${txt.length} chars)`;
    }),
  );

  steps.push(
    await run("OpenAI analyst: read a sample answer", async () => {
      const analysis = await analyzeResponse({
        mode: "written",
        promptText: "What are you really chasing in life?",
        transcriptOrText:
          "Honestly? I want people to think I have it all figured out. I say I want freedom, but what I actually chase is the look on people's faces when they're impressed by me.",
        metrics: null,
      });
      if (!analysis.interpretation || analysis.interpretation.length < 10)
        throw new Error("no interpretation returned");
      return `headline + ${analysis.observations.length} observations`;
    }),
  );

  steps.push(
    await run("AssemblyAI: API authentication", async () => {
      const apiKey = process.env.ASSEMBLYAI_API_KEY;
      if (!apiKey) throw new Error("ASSEMBLYAI_API_KEY is not set");
      const r = await fetch("https://api.assemblyai.com/v2/transcript?limit=1", {
        headers: { authorization: apiKey },
      });
      if (r.status === 401 || r.status === 403)
        throw new Error(`auth rejected (HTTP ${r.status})`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return "authenticated";
    }),
  );

  steps.push(
    await run("GPTZero: connectivity", async () => {
      if (!process.env.GPTZERO_API_KEY)
        throw new Error("GPTZERO_API_KEY is not set");
      const score = await gptzeroAiScore(
        "This is a representative sample of human-written prose used purely to confirm that the GPTZero classification endpoint is reachable and returning a probability for the supplied document.",
      );
      if (score == null)
        throw new Error("no probability returned (key invalid or endpoint error)");
      return `aiProbability=${score.toFixed(2)}`;
    }),
  );

  const ok = steps.every((s) => s.ok);
  res.json({ ok, generatedAt: new Date().toISOString(), steps });
});

// ---------- Diagnostic 2: synthetic student (analysis + profile end-to-end) ----------
router.post("/speaking/diagnostics/synthetic-run", async (_req, res) => {
  const steps: Step[] = [];
  res.setTimeout(10 * 60 * 1000);

  let promptId: number | null = null;
  let assignmentId: number | null = null;
  let attemptId: number | null = null;

  steps.push(
    await run("Load course catalog", async () => {
      const t = await db.select().from(speakingTopicsTable);
      const l = await db.select().from(speakingLecturesTable);
      const a = await db.select().from(speakingAssignmentsTable);
      const p = await db.select().from(speakingPromptsTable);
      return `${t.length} topics · ${l.length} lectures · ${a.length} assignments · ${p.length} prompts`;
    }),
  );

  steps.push(
    await run("Pick a reflection prompt", async () => {
      const prompts = await db
        .select()
        .from(speakingPromptsTable)
        .orderBy(asc(speakingPromptsTable.id));
      const prompt = prompts[0];
      if (!prompt) throw new Error("no prompt found in seed");
      promptId = prompt.id;
      assignmentId = prompt.assignmentId;
      return `prompt #${prompt.id} on assignment #${prompt.assignmentId}`;
    }),
  );

  steps.push(
    await run("Start a fresh attempt", async () => {
      if (assignmentId == null) throw new Error("no assignment resolved");
      const [created] = await db
        .insert(speakingAttemptsTable)
        .values({
          assignmentId,
          userId: DIAGNOSTIC_USER_ID,
          status: "in_progress",
        })
        .returning();
      if (!created) throw new Error("could not create attempt");
      attemptId = created.id;
      return `attempt #${created.id}`;
    }),
  );

  steps.push(
    await run("Submit a synthetic answer → AI analysis", async () => {
      if (attemptId == null || promptId == null)
        throw new Error("attempt or prompt missing");
      const [prompt] = await db
        .select()
        .from(speakingPromptsTable)
        .where(eq(speakingPromptsTable.id, promptId));
      if (!prompt) throw new Error("prompt vanished");

      const sampleAnswer =
        "I guess I'd say I'm someone who has it together. I run my own business, I take care of the people around me, I don't really need much from anyone. People come to me for advice. I like being the steady one. I don't love admitting when I'm struggling — it feels like it would let everyone down.";

      const analysis = await analyzeResponse({
        mode: "written",
        promptText: prompt.prompt,
        transcriptOrText: sampleAnswer,
        metrics: null,
      });

      const [saved] = await db
        .insert(speakingResponsesTable)
        .values({
          attemptId,
          userId: DIAGNOSTIC_USER_ID,
          promptId,
          mode: "written",
          status: "analyzed",
          textAnswer: sampleAnswer,
          headline: analysis.headline,
          interpretation: analysis.interpretation,
          observations: analysis.observations,
          analyzedAt: new Date(),
        })
        .returning();
      if (!saved || saved.status !== "analyzed")
        throw new Error("response not analyzed");
      return `headline + ${analysis.observations.length} observations recorded`;
    }),
  );

  steps.push(
    await run("Finalize attempt", async () => {
      if (attemptId == null) throw new Error("no attempt");
      const [updated] = await db
        .update(speakingAttemptsTable)
        .set({ status: "submitted", submittedAt: new Date() })
        .where(eq(speakingAttemptsTable.id, attemptId))
        .returning();
      if (!updated || updated.status !== "submitted")
        throw new Error("attempt not submitted");
      return `attempt #${updated.id} submitted`;
    }),
  );

  steps.push(
    await run("Rebuild cumulative profile from answers", async () => {
      const count = await rebuildProfile(DIAGNOSTIC_USER_ID);
      const [profile] = await db
        .select()
        .from(speakingProfileTable)
        .where(eq(speakingProfileTable.userId, DIAGNOSTIC_USER_ID))
        .limit(1);
      if (!profile) throw new Error("no profile row was written");
      const dims = Array.isArray(profile.dimensions)
        ? (profile.dimensions as unknown[]).length
        : 0;
      if (count < 1) throw new Error("profile reflects no evidence");
      if (dims < 1 && !profile.synthesis)
        throw new Error("profile has neither dimensions nor synthesis");
      return `profile from ${count} answer(s) · ${dims} dimensions`;
    }),
  );

  steps.push(
    await run("Clean up synthetic attempt", async () => {
      if (attemptId == null) return "nothing to clean";
      await db
        .delete(speakingAttemptsTable)
        .where(eq(speakingAttemptsTable.id, attemptId));
      // Rebuild so the persisted profile reflects only real answers again.
      await rebuildProfile(DIAGNOSTIC_USER_ID);
      return `removed attempt #${attemptId} (responses cascade) · profile rebuilt`;
    }),
  );

  const ok = steps.every((s) => s.ok);
  res.json({ ok, generatedAt: new Date().toISOString(), steps });
});

export default router;
