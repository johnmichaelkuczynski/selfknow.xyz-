import { eq, and, asc } from "drizzle-orm";
import {
  db,
  speakingResponsesTable,
  speakingPromptsTable,
  speakingAssignmentsTable,
  speakingProfileTable,
} from "@workspace/db";
import { chatJson } from "./ai";

export interface ProfileDimension {
  key: string;
  label: string;
  reading: string;
}

export interface ProfileResult {
  dimensions: ProfileDimension[];
  synthesis: string;
  primaryConflict: string | null;
}

const DIMENSIONS: { key: string; label: string }[] = [
  { key: "career", label: "Career & direction" },
  { key: "selfConception", label: "Self-conception" },
  { key: "worldview", label: "Worldview & values" },
  { key: "relationships", label: "How they relate to others" },
  { key: "confidence", label: "Confidence — genuine vs. performed" },
  { key: "insecurities", label: "Insecurities & what they protect" },
  { key: "strengths", label: "Real strengths" },
  { key: "growthAreas", label: "What to work on" },
  { key: "distinctiveness", label: "What makes them distinctive" },
];

interface EvidenceItem {
  code: string | null;
  topicTitle: string | null;
  prompt: string;
  isCapstone: boolean;
  said: string;
  headline: string | null;
  interpretation: string | null;
  observations: string[];
}

async function gatherEvidence(userId: string): Promise<EvidenceItem[]> {
  const responses = await db
    .select()
    .from(speakingResponsesTable)
    .where(
      and(
        eq(speakingResponsesTable.userId, userId),
        eq(speakingResponsesTable.status, "analyzed"),
      ),
    )
    .orderBy(asc(speakingResponsesTable.id));
  if (responses.length === 0) return [];

  const prompts = await db.select().from(speakingPromptsTable);
  const assignments = await db.select().from(speakingAssignmentsTable);
  const promptById = new Map(prompts.map((p) => [p.id, p]));
  const assignmentById = new Map(assignments.map((a) => [a.id, a]));

  return responses.map((r) => {
    const prompt = promptById.get(r.promptId);
    const assignment = prompt
      ? assignmentById.get(prompt.assignmentId)
      : undefined;
    return {
      code: null,
      topicTitle: assignment?.title ?? null,
      prompt: prompt?.prompt ?? "",
      isCapstone: assignment?.kind === "capstone",
      said: (r.transcript ?? r.textAnswer ?? "").trim(),
      headline: r.headline ?? null,
      interpretation: r.interpretation ?? null,
      observations: Array.isArray(r.observations)
        ? (r.observations as string[])
        : [],
    };
  });
}

function buildUserMessage(evidence: EvidenceItem[], hasCapstone: boolean): string {
  const blocks = evidence.map((e, i) => {
    const lines = [
      `### Answer ${i + 1}${e.isCapstone ? " (CAPSTONE)" : ""} — ${e.topicTitle ?? "Reflection"}`,
      `Prompt: ${e.prompt}`,
      `They said: ${e.said}`,
    ];
    if (e.interpretation) lines.push(`Prior read: ${e.interpretation}`);
    if (e.observations.length)
      lines.push(`Tells: ${e.observations.join(" | ")}`);
    return lines.join("\n");
  });

  const dimList = DIMENSIONS.map((d) => `- ${d.key}: ${d.label}`).join("\n");

  return [
    `Here is the full body of spoken/written reflections collected so far (${evidence.length} answers).`,
    blocks.join("\n\n"),
    "",
    "Build a single CUMULATIVE portrait of this person across these dimensions:",
    dimList,
    "",
    hasCapstone
      ? "They have completed the capstone. In addition to the dimensions, name their PRIMARY CONFLICT — the central tension that runs underneath the whole body of answers — and write a full synthesis that ties the dimensions together into one honest picture."
      : "They have not yet reached the capstone, so set primaryConflict to null. Still write a synthesis that ties the dimensions together into one honest picture of who they are so far.",
  ].join("\n");
}

const SYSTEM = [
  "You are the lead analyst of a voice-based self-knowledge course. You are given the entire body of a single person's reflective answers and your prior per-answer readings.",
  "Synthesize ONE cumulative, candid portrait. Be perceptive and honest, not flattering. Name patterns that span answers, contradictions between what they claim and how they say it, and blind spots. Speak to them directly as 'you'. Ground each dimension in the actual answers; never write generic filler that could apply to anyone.",
  "Respond with ONLY a JSON object with exactly these keys:",
  '{ "dimensions": Array<{ "key": string, "reading": string }> (one entry per requested dimension key, each 2-4 candid sentences), "synthesis": string (a cohesive 5-8 sentence portrait), "primaryConflict": string or null }',
].join("\n");

/**
 * Synthesizes the cumulative profile from all analyzed answers. Throws on
 * upstream/parse failure so callers can decide whether to surface it.
 */
export async function synthesizeProfile(
  userId: string,
): Promise<ProfileResult | null> {
  const evidence = await gatherEvidence(userId);
  if (evidence.length === 0) return null;
  const hasCapstone = evidence.some((e) => e.isCapstone);

  const parsed = await chatJson<{
    dimensions?: Array<{ key?: unknown; reading?: unknown }>;
    synthesis?: unknown;
    primaryConflict?: unknown;
  }>(SYSTEM, buildUserMessage(evidence, hasCapstone));

  const readingByKey = new Map<string, string>();
  if (Array.isArray(parsed.dimensions)) {
    for (const d of parsed.dimensions) {
      if (typeof d?.key === "string" && typeof d?.reading === "string") {
        const reading = d.reading.trim();
        if (reading) readingByKey.set(d.key, reading);
      }
    }
  }

  const dimensions: ProfileDimension[] = DIMENSIONS.map((d) => ({
    key: d.key,
    label: d.label,
    reading: readingByKey.get(d.key) ?? "",
  })).filter((d) => d.reading.length > 0);

  const synthesis =
    typeof parsed.synthesis === "string" ? parsed.synthesis.trim() : "";
  if (dimensions.length === 0 && !synthesis) {
    throw new Error("Profile synthesis returned nothing usable");
  }

  const primaryConflict =
    hasCapstone && typeof parsed.primaryConflict === "string"
      ? parsed.primaryConflict.trim() || null
      : null;

  return { dimensions, synthesis, primaryConflict };
}

export interface StoredProfile {
  dimensions: ProfileDimension[];
  synthesis: string | null;
  primaryConflict: string | null;
  evidenceCount: number;
}

/**
 * Reads (does NOT recompute) a user's persisted cumulative profile. Returns
 * null when the user has no profile row yet.
 */
export async function loadStoredProfile(
  userId: string,
): Promise<StoredProfile | null> {
  const [row] = await db
    .select()
    .from(speakingProfileTable)
    .where(eq(speakingProfileTable.userId, userId))
    .limit(1);
  if (!row) return null;
  const dimensions = Array.isArray(row.dimensions)
    ? (row.dimensions as ProfileDimension[]).filter(
        (d) => d && typeof d.reading === "string" && d.reading.trim().length > 0,
      )
    : [];
  return {
    dimensions,
    synthesis: row.synthesis?.trim() || null,
    primaryConflict: row.primaryConflict?.trim() || null,
    evidenceCount: row.evidenceCount,
  };
}

/**
 * Renders a stored profile into a compact prompt block so the tutor and starter
 * generator can ground their questions in what the course already knows about
 * the user. Returns "" when there is nothing substantive to draw on yet.
 */
export function profilePromptBlock(p: StoredProfile): string {
  const body: string[] = [];
  if (p.synthesis) body.push(`Portrait so far: ${p.synthesis}`);
  if (p.dimensions.length) {
    body.push("By dimension:");
    for (const d of p.dimensions) body.push(`- ${d.label}: ${d.reading}`);
  }
  if (p.primaryConflict) body.push(`Their core conflict: ${p.primaryConflict}`);
  if (body.length === 0) return "";
  return [
    `WHAT YOU ALREADY KNOW ABOUT THIS STUDENT (drawn from ${p.evidenceCount} of their earlier answers in this course):`,
    ...body,
  ].join("\n");
}

/**
 * Recomputes and persists one user's cumulative profile from their own analyzed
 * answers. Returns that user's evidence count.
 */
export async function rebuildProfile(userId: string): Promise<number> {
  const evidence = await db
    .select({ id: speakingResponsesTable.id })
    .from(speakingResponsesTable)
    .where(
      and(
        eq(speakingResponsesTable.userId, userId),
        eq(speakingResponsesTable.status, "analyzed"),
      ),
    );
  const evidenceCount = evidence.length;

  const result = await synthesizeProfile(userId);
  const [existing] = await db
    .select()
    .from(speakingProfileTable)
    .where(eq(speakingProfileTable.userId, userId))
    .limit(1);

  const values = {
    userId,
    dimensions: result?.dimensions ?? [],
    synthesis: result?.synthesis ?? null,
    primaryConflict: result?.primaryConflict ?? null,
    evidenceCount,
    updatedAt: new Date(),
  };

  if (existing) {
    await db
      .update(speakingProfileTable)
      .set(values)
      .where(eq(speakingProfileTable.id, existing.id));
  } else {
    await db.insert(speakingProfileTable).values(values);
  }

  return evidenceCount;
}
