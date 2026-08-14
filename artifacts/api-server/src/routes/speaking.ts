import { randomUUID } from "node:crypto";
import { Router, raw, type IRouter, type Request, type Response } from "express";
import { eq, and, asc, desc, inArray } from "drizzle-orm";
import {
  db,
  speakingTopicsTable,
  speakingLecturesTable,
  speakingAssignmentsTable,
  speakingPromptsTable,
  speakingAttemptsTable,
  speakingResponsesTable,
  speakingRecordingsTable,
  speakingLectureStartersTable,
  speakingPersonalStartersTable,
  speakingProfileTable,
} from "@workspace/db";
import {
  GetSpeakingOverviewResponse,
  GetSpeakingUnitResponse,
  GetSpeakingLectureResponse,
  GetLectureStartersResponse,
  TutorChatBody,
  TutorChatResponse,
  TutorChatVoiceBody,
  TutorChatVoiceResponse,
  GetSpeakingAssignmentResponse,
  StartSpeakingAttemptResponse,
  ListSpeakingAttemptsResponse,
  GetSpeakingAttemptResponse,
  SubmitSpeakingResponseBody,
  SubmitSpeakingResponseResponse,
  FinalizeSpeakingAttemptResponse,
  GetSpeakingProgressResponse,
  GetSpeakingProfileResponse,
} from "@workspace/api-zod";
import { transcribeRecording } from "../lib/speech";
import { analyzeResponse } from "../lib/analyze";
import {
  rebuildProfile,
  loadStoredProfile,
  profilePromptBlock,
} from "../lib/profile";
import { generateStarterQuestions, tutorReply } from "../lib/tutor";

const router: IRouter = Router();

const UNIT_TITLES: Record<number, { title: string; summary: string }> = {
  1: {
    title: "Unit 1 — The self you present",
    summary:
      "Who you say you are, how you spend your days, what you'd do with total freedom, the work that doesn't feel like work, what you're really chasing, how you locate your own value, and the story you tell about how you got here.",
  },
  2: {
    title: "Unit 2 — How you see the world",
    summary:
      "Your default lens on reality, whether you sit at the center or the edge, whether the world feels friendly, hostile, or indifferent, what you think is wrong with others and with yourself, how much control you believe you have, and how you assign luck and credit.",
  },
  3: {
    title: "Unit 3 — How you relate to others",
    summary:
      "How you handle the people you need and the people who need you, the impression you manage, what you hope no one notices, how you fight, who you measure yourself against, and what you give versus withhold.",
  },
  4: {
    title: "Unit 4 — The core: confidence, conflict, and what makes you you",
    summary:
      "Where your confidence is real and where it's performed, your deepest insecurity, what you're genuinely best at, how you're distinctive and how you're typical, your primary conflict, and a final capstone self-portrait.",
  },
};

function parseId(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return parseInt(value ?? "", 10);
}

type ResponseRow = typeof speakingResponsesTable.$inferSelect;
type AttemptRow = typeof speakingAttemptsTable.$inferSelect;
type AssignmentRow = typeof speakingAssignmentsTable.$inferSelect;

async function loadPrompts(assignmentId: number) {
  const prompts = await db
    .select()
    .from(speakingPromptsTable)
    .where(eq(speakingPromptsTable.assignmentId, assignmentId))
    .orderBy(asc(speakingPromptsTable.position), asc(speakingPromptsTable.id));

  const topicIds = prompts
    .map((p) => p.topicId)
    .filter((id): id is number => id != null);
  const topics = topicIds.length
    ? await db
        .select()
        .from(speakingTopicsTable)
        .where(inArray(speakingTopicsTable.id, topicIds))
    : [];
  const topicById = new Map(topics.map((t) => [t.id, t]));

  return prompts.map((p) => {
    const topic = p.topicId != null ? topicById.get(p.topicId) : undefined;
    return {
      id: p.id,
      position: p.position,
      mode: p.mode as "spoken" | "written",
      prompt: p.prompt,
      code: topic?.code ?? null,
      topicTitle: topic?.title ?? null,
      targetSeconds: p.targetSeconds ?? null,
      rubric: p.rubric ?? null,
      guidance: p.guidance ?? null,
    };
  });
}

function assignmentMode(prompts: { mode: string }[]): "spoken" | "written" | "mixed" {
  const hasSpoken = prompts.some((p) => p.mode === "spoken");
  const hasWritten = prompts.some((p) => p.mode === "written");
  if (hasSpoken && hasWritten) return "mixed";
  if (hasWritten) return "written";
  return "spoken";
}

function serializeResponse(row: ResponseRow) {
  return {
    id: row.id,
    promptId: row.promptId,
    mode: row.mode as "spoken" | "written",
    status: row.status as "pending" | "analyzed" | "failed",
    textAnswer: row.textAnswer ?? null,
    recordingObjectPath: row.recordingObjectPath ?? null,
    mediaKind: (row.mediaKind as "audio" | "video" | null) ?? null,
    durationMs: row.durationMs ?? null,
    transcript: row.transcript ?? null,
    metrics: (row.metrics as Record<string, number> | null) ?? null,
    headline: row.headline ?? null,
    interpretation: row.interpretation ?? null,
    observations: (row.observations as string[] | null) ?? [],
    errorMessage: row.errorMessage ?? null,
    analyzedAt: row.analyzedAt ? row.analyzedAt.toISOString() : null,
  };
}

async function buildAssignmentSummary(a: AssignmentRow, userId: string | null) {
  const prompts = await db
    .select({ mode: speakingPromptsTable.mode })
    .from(speakingPromptsTable)
    .where(eq(speakingPromptsTable.assignmentId, a.id));

  if (!userId) {
    return {
      id: a.id,
      kind: a.kind as "homework" | "test" | "capstone",
      title: a.title,
      unitNumber: a.unitNumber,
      mode: assignmentMode(prompts),
      promptCount: prompts.length,
      status: "not_started" as const,
      lastAttemptId: null,
    };
  }

  const attempts = await db
    .select()
    .from(speakingAttemptsTable)
    .where(
      and(
        eq(speakingAttemptsTable.assignmentId, a.id),
        eq(speakingAttemptsTable.userId, userId),
      ),
    )
    .orderBy(asc(speakingAttemptsTable.id));
  const submitted = attempts.filter((x) => x.status === "submitted");
  const inProgress = attempts.find((x) => x.status === "in_progress");
  const status: "not_started" | "in_progress" | "submitted" = inProgress
    ? "in_progress"
    : submitted.length > 0
      ? "submitted"
      : "not_started";
  const last = attempts[attempts.length - 1];
  return {
    id: a.id,
    kind: a.kind as "homework" | "test" | "capstone",
    title: a.title,
    unitNumber: a.unitNumber,
    mode: assignmentMode(prompts),
    promptCount: prompts.length,
    status,
    lastAttemptId: last?.id ?? null,
  };
}

async function buildUnit(unitNumber: number, userId: string | null) {
  const lectures = await db
    .select({
      id: speakingLecturesTable.id,
      code: speakingLecturesTable.code,
      title: speakingLecturesTable.title,
    })
    .from(speakingLecturesTable)
    .where(eq(speakingLecturesTable.unitNumber, unitNumber))
    .orderBy(asc(speakingLecturesTable.position), asc(speakingLecturesTable.id));

  const assignments = await db
    .select()
    .from(speakingAssignmentsTable)
    .where(eq(speakingAssignmentsTable.unitNumber, unitNumber))
    .orderBy(asc(speakingAssignmentsTable.position));

  const assignmentSummaries = await Promise.all(
    assignments.map((a) => buildAssignmentSummary(a, userId)),
  );

  const meta = UNIT_TITLES[unitNumber] ?? {
    title: `Unit ${unitNumber}`,
    summary: "",
  };

  return {
    unitNumber,
    title: meta.title,
    summary: meta.summary,
    lectures,
    assignments: assignmentSummaries,
  };
}

async function serializeAttempt(attempt: AttemptRow) {
  const [assignment] = await db
    .select()
    .from(speakingAssignmentsTable)
    .where(eq(speakingAssignmentsTable.id, attempt.assignmentId));
  const prompts = await loadPrompts(attempt.assignmentId);
  const responses = await db
    .select()
    .from(speakingResponsesTable)
    .where(eq(speakingResponsesTable.attemptId, attempt.id))
    .orderBy(asc(speakingResponsesTable.id));

  return {
    id: attempt.id,
    assignmentId: attempt.assignmentId,
    assignmentTitle: assignment?.title ?? null,
    unitNumber: assignment?.unitNumber ?? null,
    kind: assignment?.kind ?? null,
    status: attempt.status as "in_progress" | "submitted",
    startedAt: attempt.startedAt.toISOString(),
    submittedAt: attempt.submittedAt ? attempt.submittedAt.toISOString() : null,
    prompts,
    responses: responses.map(serializeResponse),
  };
}

router.get("/speaking/overview", async (req, res) => {
  const userId = req.userId ?? null;
  const units = await Promise.all(
    [1, 2, 3, 4].map((n) => buildUnit(n, userId)),
  );
  const assignmentsTotal = units.reduce((s, u) => s + u.assignments.length, 0);
  const assignmentsCompleted = units.reduce(
    (s, u) => s + u.assignments.filter((a) => a.status === "submitted").length,
    0,
  );
  const allAttempts = userId
    ? await db
        .select()
        .from(speakingAttemptsTable)
        .where(eq(speakingAttemptsTable.userId, userId))
    : [];

  res.json(
    GetSpeakingOverviewResponse.parse({
      title: "KnowThySelf — Voice-Powered Self-Knowledge",
      units,
      totals: {
        assignmentsCompleted,
        assignmentsTotal,
        attemptsCount: allAttempts.length,
      },
    }),
  );
});

router.get("/speaking/units/:unitNumber", async (req, res): Promise<void> => {
  const unitNumber = parseId(req.params.unitNumber);
  if (!Number.isFinite(unitNumber) || unitNumber < 1 || unitNumber > 4) {
    res.status(404).json({ error: "unit not found" });
    return;
  }
  const unit = await buildUnit(unitNumber, req.userId ?? null);
  res.json(GetSpeakingUnitResponse.parse(unit));
});

router.get("/speaking/lectures/:lectureId", async (req, res): Promise<void> => {
  const lectureId = parseId(req.params.lectureId);
  if (!Number.isFinite(lectureId)) {
    res.status(404).json({ error: "lecture not found" });
    return;
  }
  const [lecture] = await db
    .select()
    .from(speakingLecturesTable)
    .where(eq(speakingLecturesTable.id, lectureId));
  if (!lecture) {
    res.status(404).json({ error: "lecture not found" });
    return;
  }
  const meta = UNIT_TITLES[lecture.unitNumber];
  res.json(
    GetSpeakingLectureResponse.parse({
      id: lecture.id,
      unitNumber: lecture.unitNumber,
      code: lecture.code,
      title: lecture.title,
      body: lecture.body,
      unitTitle: meta?.title ?? null,
    }),
  );
});

function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((q): q is string => typeof q === "string")
    : [];
}

async function loadLectureContext(lectureId: number) {
  const [lecture] = await db
    .select()
    .from(speakingLecturesTable)
    .where(eq(speakingLecturesTable.id, lectureId));
  if (!lecture) return null;
  const meta = UNIT_TITLES[lecture.unitNumber];
  return {
    id: lecture.id,
    title: lecture.title,
    unitTitle: meta?.title ?? null,
    body: lecture.body,
  };
}

router.get(
  "/speaking/lectures/:lectureId/starters",
  async (req, res): Promise<void> => {
    const lectureId = parseId(req.params.lectureId);
    if (!Number.isFinite(lectureId)) {
      res.status(404).json({ error: "lecture not found" });
      return;
    }
    const lecture = await loadLectureContext(lectureId);
    if (!lecture) {
      res.status(404).json({ error: "lecture not found" });
      return;
    }

    const userId = req.userId ?? null;

    // Personalized starters only available when user is authenticated and has a profile.
    if (userId) {
      const profile = await loadStoredProfile(userId);
      const profileBlock = profile ? profilePromptBlock(profile) : "";

      if (profileBlock) {
        const evidenceCount = profile!.evidenceCount;
        const [pcached] = await db
          .select()
          .from(speakingPersonalStartersTable)
          .where(
            and(
              eq(speakingPersonalStartersTable.userId, userId),
              eq(speakingPersonalStartersTable.lectureId, lectureId),
            ),
          );
        const pcachedQuestions =
          pcached && pcached.evidenceCount === evidenceCount
            ? toStringArray(pcached.questions)
            : [];
        if (pcachedQuestions.length > 0) {
          res.json(
            GetLectureStartersResponse.parse({ questions: pcachedQuestions }),
          );
          return;
        }

        try {
          const questions = await generateStarterQuestions(lecture, profileBlock);
          await db
            .insert(speakingPersonalStartersTable)
            .values({ userId, lectureId, questions, evidenceCount })
            .onConflictDoUpdate({
              target: [
                speakingPersonalStartersTable.userId,
                speakingPersonalStartersTable.lectureId,
              ],
              set: { questions, evidenceCount, updatedAt: new Date() },
            });
          res.json(GetLectureStartersResponse.parse({ questions }));
        } catch (err) {
          req.log.error(
            { err, lectureId },
            "Personalized starter generation failed",
          );
          res.status(502).json({ error: "could not generate starter questions" });
        }
        return;
      }
    }

    // No profile or unauthenticated: fall back to curriculum-shared starters.
    const [cached] = await db
      .select()
      .from(speakingLectureStartersTable)
      .where(eq(speakingLectureStartersTable.lectureId, lectureId));
    const cachedQuestions = toStringArray(cached?.questions);
    if (cachedQuestions.length > 0) {
      res.json(GetLectureStartersResponse.parse({ questions: cachedQuestions }));
      return;
    }

    try {
      const questions = await generateStarterQuestions(lecture);
      await db
        .insert(speakingLectureStartersTable)
        .values({ lectureId, questions })
        .onConflictDoUpdate({
          target: speakingLectureStartersTable.lectureId,
          set: { questions },
        });
      res.json(GetLectureStartersResponse.parse({ questions }));
    } catch (err) {
      req.log.error({ err, lectureId }, "Starter generation failed");
      res.status(502).json({ error: "could not generate starter questions" });
    }
  },
);

router.post(
  "/speaking/lectures/:lectureId/tutor",
  async (req, res): Promise<void> => {
    const lectureId = parseId(req.params.lectureId);
    if (!Number.isFinite(lectureId)) {
      res.status(404).json({ error: "lecture not found" });
      return;
    }

    const parsedBody = TutorChatBody.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({ error: "invalid request body" });
      return;
    }
    const messages = parsedBody.data.messages;
    if (messages.length === 0) {
      res.status(400).json({ error: "messages cannot be empty" });
      return;
    }
    if (messages.some((m) => m.content.trim().length === 0)) {
      res.status(400).json({ error: "messages cannot be empty" });
      return;
    }
    if (messages[messages.length - 1]?.role !== "user") {
      res.status(400).json({ error: "the last message must be from the user" });
      return;
    }

    const lecture = await loadLectureContext(lectureId);
    if (!lecture) {
      res.status(404).json({ error: "lecture not found" });
      return;
    }

    const profile = await loadStoredProfile(req.userId!);
    const profileBlock = profile ? profilePromptBlock(profile) : "";

    try {
      const reply = await tutorReply(lecture, messages, profileBlock);
      res.json(TutorChatResponse.parse({ reply }));
    } catch (err) {
      req.log.error({ err, lectureId }, "Tutor chat failed");
      res.status(502).json({ error: "the tutor could not respond right now" });
    }
  },
);

// Spoken tutor turn: the client sends prior chat history plus a recording of the
// new question. We transcribe it, read its delivery as tells, and let the tutor
// respond to BOTH what was said and how it was said. Fails loud (502) rather
// than fabricating a transcript or reply.
router.post(
  "/speaking/lectures/:lectureId/tutor/voice",
  async (req, res): Promise<void> => {
    const lectureId = parseId(req.params.lectureId);
    if (!Number.isFinite(lectureId)) {
      res.status(404).json({ error: "lecture not found" });
      return;
    }

    const parsedBody = TutorChatVoiceBody.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({ error: "invalid request body" });
      return;
    }
    const history = parsedBody.data.messages;
    const recordingObjectPath = parsedBody.data.recordingObjectPath;
    if (history.some((m) => m.content.trim().length === 0)) {
      res.status(400).json({ error: "messages cannot be empty" });
      return;
    }

    const lecture = await loadLectureContext(lectureId);
    if (!lecture) {
      res.status(404).json({ error: "lecture not found" });
      return;
    }

    // Only accept recordings this app stored for this user (db:<token>). An
    // arbitrary object-storage path is rejected so a caller can never point the
    // transcriber at another user's audio.
    if (!recordingObjectPath.startsWith("db:")) {
      res.status(400).json({ error: "unsupported recording reference" });
      return;
    }
    const token = recordingObjectPath.slice(3);
    const [owned] = await db
      .select({ id: speakingRecordingsTable.id })
      .from(speakingRecordingsTable)
      .where(
        and(
          eq(speakingRecordingsTable.token, token),
          eq(speakingRecordingsTable.userId, req.userId!),
        ),
      );
    if (!owned) {
      res.status(404).json({ error: "recording not found" });
      return;
    }

    let transcript: string;
    let metrics;
    try {
      const result = await transcribeRecording(recordingObjectPath, req.userId!);
      transcript = result.transcript.trim();
      metrics = result.metrics;
    } catch (err) {
      req.log.error({ err, lectureId }, "Tutor voice transcription failed");
      res
        .status(502)
        .json({ error: "we couldn't transcribe that recording right now" });
      return;
    }

    if (transcript.length === 0) {
      res
        .status(400)
        .json({ error: "we couldn't make out any words — try recording again" });
      return;
    }

    const profile = await loadStoredProfile(req.userId!);
    const profileBlock = profile ? profilePromptBlock(profile) : "";

    const messages = [...history, { role: "user" as const, content: transcript }];

    try {
      const reply = await tutorReply(lecture, messages, profileBlock, metrics);
      res.json(TutorChatVoiceResponse.parse({ transcript, reply }));
    } catch (err) {
      req.log.error({ err, lectureId }, "Tutor voice chat failed");
      res.status(502).json({ error: "the tutor could not respond right now" });
    }
  },
);

router.get(
  "/speaking/assignments/:assignmentId",
  async (req, res): Promise<void> => {
    const assignmentId = parseId(req.params.assignmentId);
    if (!Number.isFinite(assignmentId)) {
      res.status(404).json({ error: "assignment not found" });
      return;
    }
    const [assignment] = await db
      .select()
      .from(speakingAssignmentsTable)
      .where(eq(speakingAssignmentsTable.id, assignmentId));
    if (!assignment) {
      res.status(404).json({ error: "assignment not found" });
      return;
    }
    const prompts = await loadPrompts(assignmentId);
    res.json(
      GetSpeakingAssignmentResponse.parse({
        id: assignment.id,
        kind: assignment.kind as "homework" | "test" | "capstone",
        title: assignment.title,
        unitNumber: assignment.unitNumber,
        instructions: assignment.instructions ?? null,
        prompts,
      }),
    );
  },
);

router.post(
  "/speaking/assignments/:assignmentId/start",
  async (req, res): Promise<void> => {
    const assignmentId = parseId(req.params.assignmentId);
    if (!Number.isFinite(assignmentId)) {
      res.status(404).json({ error: "assignment not found" });
      return;
    }
    const [assignment] = await db
      .select()
      .from(speakingAssignmentsTable)
      .where(eq(speakingAssignmentsTable.id, assignmentId));
    if (!assignment) {
      res.status(404).json({ error: "assignment not found" });
      return;
    }

    const userId = req.userId!;
    const existing = await db
      .select()
      .from(speakingAttemptsTable)
      .where(
        and(
          eq(speakingAttemptsTable.assignmentId, assignmentId),
          eq(speakingAttemptsTable.userId, userId),
        ),
      )
      .orderBy(desc(speakingAttemptsTable.id));
    const resume = existing.find((a) => a.status === "in_progress");

    const attempt =
      resume ??
      (
        await db
          .insert(speakingAttemptsTable)
          .values({ assignmentId, userId })
          .returning()
      )[0]!;

    res.json(StartSpeakingAttemptResponse.parse(await serializeAttempt(attempt)));
  },
);

router.get("/speaking/attempts", async (req, res) => {
  const attempts = await db
    .select()
    .from(speakingAttemptsTable)
    .where(eq(speakingAttemptsTable.userId, req.userId!))
    .orderBy(desc(speakingAttemptsTable.id));
  const assignmentIds = [...new Set(attempts.map((a) => a.assignmentId))];
  const assignments = assignmentIds.length
    ? await db
        .select()
        .from(speakingAssignmentsTable)
        .where(inArray(speakingAssignmentsTable.id, assignmentIds))
    : [];
  const byId = new Map(assignments.map((a) => [a.id, a]));

  const summaries = attempts.map((a) => {
    const assignment = byId.get(a.assignmentId);
    return {
      id: a.id,
      assignmentId: a.assignmentId,
      assignmentTitle: assignment?.title ?? "Reflection",
      unitNumber: assignment?.unitNumber ?? 0,
      kind: assignment?.kind ?? "homework",
      status: a.status as "in_progress" | "submitted",
      startedAt: a.startedAt.toISOString(),
      submittedAt: a.submittedAt ? a.submittedAt.toISOString() : null,
    };
  });

  res.json(ListSpeakingAttemptsResponse.parse(summaries));
});

router.get("/speaking/attempts/:attemptId", async (req, res): Promise<void> => {
  const attemptId = parseId(req.params.attemptId);
  if (!Number.isFinite(attemptId)) {
    res.status(404).json({ error: "attempt not found" });
    return;
  }
  const [attempt] = await db
    .select()
    .from(speakingAttemptsTable)
    .where(
      and(
        eq(speakingAttemptsTable.id, attemptId),
        eq(speakingAttemptsTable.userId, req.userId!),
      ),
    );
  if (!attempt) {
    res.status(404).json({ error: "attempt not found" });
    return;
  }
  res.json(GetSpeakingAttemptResponse.parse(await serializeAttempt(attempt)));
});

// Accept raw recorded audio/video bytes directly and store them in Postgres.
// This removes the dependency on external object storage. Returns a synthetic
// path token (`db:<token>`) that is later passed as `recordingObjectPath`.
const MAX_RECORDING_BYTES = 50 * 1024 * 1024; // 50 MB

// Only media is ever stored here, so reject anything else. This also prevents
// the same-origin serve endpoint from being abused to host executable content.
function isAllowedRecordingMime(mime: string): boolean {
  return mime.startsWith("audio/") || mime.startsWith("video/");
}

router.post(
  "/speaking/recordings",
  raw({ type: () => true, limit: MAX_RECORDING_BYTES }),
  async (req: Request, res: Response): Promise<void> => {
    const buffer = req.body;
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
      res.status(400).json({ error: "empty recording body" });
      return;
    }

    const mimeType =
      req.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase() ?? "";
    if (!isAllowedRecordingMime(mimeType)) {
      res
        .status(415)
        .json({ error: "only audio or video recordings are accepted" });
      return;
    }

    const token = randomUUID();

    await db.insert(speakingRecordingsTable).values({
      userId: req.userId!,
      token,
      mimeType,
      byteSize: buffer.length,
      data: buffer,
    });

    res.json({ recordingObjectPath: `db:${token}` });
  },
);

// Serve stored recording bytes back for playback.
router.get(
  "/speaking/recordings/:token",
  async (req: Request, res: Response): Promise<void> => {
    const token = String(req.params.token);
    const [row] = await db
      .select()
      .from(speakingRecordingsTable)
      .where(
        and(
          eq(speakingRecordingsTable.token, token),
          eq(speakingRecordingsTable.userId, req.userId!),
        ),
      );
    if (!row) {
      res.status(404).json({ error: "recording not found" });
      return;
    }

    // Defense in depth: only ever reflect a known media type, and forbid
    // content-type sniffing so stored bytes can't be reinterpreted as HTML/JS.
    const safeMime = isAllowedRecordingMime(row.mimeType)
      ? row.mimeType
      : "application/octet-stream";
    res.setHeader("Content-Type", safeMime);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Length", String(row.byteSize));
    res.setHeader("Cache-Control", "private, max-age=31536000, immutable");
    res.send(row.data);
  },
);

router.post(
  "/speaking/attempts/:attemptId/responses",
  async (req: Request, res: Response): Promise<void> => {
    const attemptId = parseId(req.params.attemptId);
    if (!Number.isFinite(attemptId)) {
      res.status(404).json({ error: "attempt not found" });
      return;
    }
    const parsed = SubmitSpeakingResponseBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "invalid response body" });
      return;
    }
    const body = parsed.data;

    const [attempt] = await db
      .select()
      .from(speakingAttemptsTable)
      .where(
        and(
          eq(speakingAttemptsTable.id, attemptId),
          eq(speakingAttemptsTable.userId, req.userId!),
        ),
      );
    if (!attempt) {
      res.status(404).json({ error: "attempt not found" });
      return;
    }

    const [prompt] = await db
      .select()
      .from(speakingPromptsTable)
      .where(eq(speakingPromptsTable.id, body.promptId));
    if (!prompt || prompt.assignmentId !== attempt.assignmentId) {
      res.status(404).json({ error: "prompt not found for this attempt" });
      return;
    }

    if (body.mode !== prompt.mode) {
      res.status(400).json({
        error: `response mode "${body.mode}" does not match prompt mode "${prompt.mode}"`,
      });
      return;
    }

    if (body.mode === "spoken" && !body.recordingObjectPath) {
      res.status(400).json({ error: "recordingObjectPath is required for spoken responses" });
      return;
    }
    if (body.mode === "written" && !body.textAnswer?.trim()) {
      res.status(400).json({ error: "textAnswer is required for written responses" });
      return;
    }

    // Ownership guard: a db:<token> recording must belong to the caller before
    // we transcribe it. Reject up front so one user can never analyze another
    // user's recording by replaying their token.
    if (
      body.mode === "spoken" &&
      body.recordingObjectPath?.startsWith("db:")
    ) {
      const token = body.recordingObjectPath.slice(3);
      const [owned] = await db
        .select({ id: speakingRecordingsTable.id })
        .from(speakingRecordingsTable)
        .where(
          and(
            eq(speakingRecordingsTable.token, token),
            eq(speakingRecordingsTable.userId, req.userId!),
          ),
        );
      if (!owned) {
        res.status(404).json({ error: "recording not found" });
        return;
      }
    }

    // Upsert: remove any prior response for this (attempt, prompt) pair.
    const prior = await db
      .select()
      .from(speakingResponsesTable)
      .where(eq(speakingResponsesTable.attemptId, attemptId));
    const existing = prior.find((r) => r.promptId === body.promptId);
    if (existing) {
      await db
        .delete(speakingResponsesTable)
        .where(eq(speakingResponsesTable.id, existing.id));
    }

    try {
      let transcript: string | null = null;
      let metrics: Record<string, number> | null = null;

      if (body.mode === "spoken") {
        const result = await transcribeRecording(
          body.recordingObjectPath!,
          req.userId!,
        );
        transcript = result.transcript;
        metrics = result.metrics as unknown as Record<string, number>;
      }

      const analysis = await analyzeResponse({
        mode: body.mode,
        promptText: prompt.prompt,
        transcriptOrText:
          body.mode === "spoken" ? (transcript ?? "") : (body.textAnswer ?? ""),
        metrics:
          body.mode === "spoken"
            ? (metrics as unknown as import("../lib/speech").SpeechMetrics)
            : null,
      });

      const [saved] = await db
        .insert(speakingResponsesTable)
        .values({
          attemptId,
          userId: req.userId!,
          promptId: body.promptId,
          mode: body.mode,
          status: "analyzed",
          textAnswer: body.mode === "written" ? (body.textAnswer ?? null) : null,
          recordingObjectPath: body.recordingObjectPath ?? null,
          mediaKind: body.mediaKind ?? null,
          durationMs: body.durationMs ?? null,
          transcript,
          metrics,
          headline: analysis.headline,
          interpretation: analysis.interpretation,
          observations: analysis.observations,
          analyzedAt: new Date(),
        })
        .returning();

      // Best-effort: rebuild the cumulative profile after each new reading.
      // A profile-synthesis failure must not fail the user's submission.
      try {
        await rebuildProfile(req.userId!);
      } catch (profileError) {
        req.log.error(
          { err: profileError },
          "Profile rebuild failed after response analysis",
        );
      }

      res.json(SubmitSpeakingResponseResponse.parse(serializeResponse(saved!)));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "analysis failed";
      req.log.error({ err: error }, "Speaking response analysis failed");
      await db.insert(speakingResponsesTable).values({
        attemptId,
        userId: req.userId!,
        promptId: body.promptId,
        mode: body.mode,
        status: "failed",
        textAnswer: body.mode === "written" ? (body.textAnswer ?? null) : null,
        recordingObjectPath: body.recordingObjectPath ?? null,
        mediaKind: body.mediaKind ?? null,
        durationMs: body.durationMs ?? null,
        errorMessage: message,
      });
      res.status(502).json({ error: `Analysis failed: ${message}` });
    }
  },
);

router.post(
  "/speaking/attempts/:attemptId/submit",
  async (req, res): Promise<void> => {
    const attemptId = parseId(req.params.attemptId);
    if (!Number.isFinite(attemptId)) {
      res.status(404).json({ error: "attempt not found" });
      return;
    }
    const [attempt] = await db
      .select()
      .from(speakingAttemptsTable)
      .where(
        and(
          eq(speakingAttemptsTable.id, attemptId),
          eq(speakingAttemptsTable.userId, req.userId!),
        ),
      );
    if (!attempt) {
      res.status(404).json({ error: "attempt not found" });
      return;
    }

    const [updated] = await db
      .update(speakingAttemptsTable)
      .set({ status: "submitted", submittedAt: new Date() })
      .where(eq(speakingAttemptsTable.id, attemptId))
      .returning();

    res.json(
      FinalizeSpeakingAttemptResponse.parse(await serializeAttempt(updated!)),
    );
  },
);

router.get("/speaking/progress", async (req, res) => {
  const userId = req.userId!;
  const units = await Promise.all(
    [1, 2, 3, 4].map((n) => buildUnit(n, userId)),
  );
  const allAssignments = await db.select().from(speakingAssignmentsTable);
  const attempts = await db
    .select()
    .from(speakingAttemptsTable)
    .where(eq(speakingAttemptsTable.userId, userId));
  const submitted = attempts.filter((a) => a.status === "submitted");

  const totalAssignments = allAssignments.length;
  const completedAssignments = units.reduce(
    (s, u) => s + u.assignments.filter((a) => a.status === "submitted").length,
    0,
  );

  const allResponses = await db
    .select()
    .from(speakingResponsesTable)
    .where(eq(speakingResponsesTable.userId, userId));
  const analyzedResponses = allResponses.filter((r) => r.status === "analyzed");

  const unitProgress = units.map((u) => ({
    unitNumber: u.unitNumber,
    title: u.title,
    completed: u.assignments.filter((a) => a.status === "submitted").length,
    total: u.assignments.length,
  }));

  // Per-topic progress: responses are linked to topics via their prompt's topicId.
  const allTopics = await db
    .select()
    .from(speakingTopicsTable)
    .orderBy(asc(speakingTopicsTable.position));
  const allPrompts = await db.select().from(speakingPromptsTable);
  const promptTopicById = new Map(
    allPrompts.map((p) => [p.id, p.topicId ?? null]),
  );
  const topicAgg = new Map<number, { responses: number; analyzed: number }>();
  for (const r of allResponses) {
    const topicId = promptTopicById.get(r.promptId);
    if (topicId == null) continue;
    const agg = topicAgg.get(topicId) ?? { responses: 0, analyzed: 0 };
    agg.responses += 1;
    if (r.status === "analyzed") agg.analyzed += 1;
    topicAgg.set(topicId, agg);
  }
  const topicProgress = allTopics.map((t) => {
    const agg = topicAgg.get(t.id);
    return {
      topicId: t.id,
      title: t.title,
      unitNumber: t.unitNumber,
      responses: agg?.responses ?? 0,
      analyzedResponses: agg?.analyzed ?? 0,
    };
  });

  const assignmentById = new Map(allAssignments.map((a) => [a.id, a]));
  const recent = submitted
    .sort(
      (a, b) =>
        (b.submittedAt?.getTime() ?? 0) - (a.submittedAt?.getTime() ?? 0),
    )
    .slice(0, 10)
    .map((a) => {
      const assignment = assignmentById.get(a.assignmentId);
      return {
        id: a.id,
        title: assignment?.title ?? "Reflection",
        kind: assignment?.kind ?? "homework",
        at: (a.submittedAt ?? a.startedAt).toISOString(),
        unitNumber: assignment?.unitNumber ?? null,
      };
    });

  res.json(
    GetSpeakingProgressResponse.parse({
      totalAssignments,
      completedAssignments,
      totalAttempts: attempts.length,
      answersAnalyzed: analyzedResponses.length,
      units: unitProgress,
      topics: topicProgress,
      recent,
    }),
  );
});

router.get("/speaking/profile", async (req, res) => {
  const [profile] = await db
    .select()
    .from(speakingProfileTable)
    .where(eq(speakingProfileTable.userId, req.userId!))
    .limit(1);

  res.json(
    GetSpeakingProfileResponse.parse({
      evidenceCount: profile?.evidenceCount ?? 0,
      dimensions:
        (profile?.dimensions as
          | { key: string; label: string; reading: string }[]
          | null) ?? [],
      synthesis: profile?.synthesis ?? null,
      primaryConflict: profile?.primaryConflict ?? null,
      updatedAt: profile?.updatedAt ? profile.updatedAt.toISOString() : null,
    }),
  );
});

// ── Course download (public) ──────────────────────────────────────────────────
// Returns the full curriculum as a plaintext file: all lectures in order plus
// homework and exam prompts at the end of each unit.
router.get("/course/download", async (_req, res): Promise<void> => {
  try {
    const topics = await db
      .select()
      .from(speakingTopicsTable)
      .orderBy(asc(speakingTopicsTable.unitNumber), asc(speakingTopicsTable.position), asc(speakingTopicsTable.id));

    const lectures = await db
      .select()
      .from(speakingLecturesTable)
      .orderBy(asc(speakingLecturesTable.unitNumber), asc(speakingLecturesTable.position), asc(speakingLecturesTable.id));

    const assignments = await db
      .select()
      .from(speakingAssignmentsTable)
      .orderBy(asc(speakingAssignmentsTable.unitNumber), asc(speakingAssignmentsTable.position));

    const prompts = await db
      .select()
      .from(speakingPromptsTable)
      .orderBy(asc(speakingPromptsTable.assignmentId), asc(speakingPromptsTable.position));

    const promptsByAssignment = new Map<number, typeof prompts>();
    for (const p of prompts) {
      const list = promptsByAssignment.get(p.assignmentId) ?? [];
      list.push(p);
      promptsByAssignment.set(p.assignmentId, list);
    }

    const lines: string[] = [
      "KNOWTHYSELF — VOICE-POWERED SELF-KNOWLEDGE",
      "A complete course in honest self-inquiry",
      "https://knowthyself.replit.app/",
      "",
      "=".repeat(72),
      "",
    ];

    let currentUnit = 0;
    const lectureByTopicId = new Map(lectures.map((l) => [l.topicId, l]));

    for (const topic of topics) {
      if (topic.unitNumber !== currentUnit) {
        currentUnit = topic.unitNumber;
        const meta = UNIT_TITLES[currentUnit];
        lines.push("");
        lines.push("=".repeat(72));
        lines.push(`UNIT ${currentUnit} — ${meta?.title?.replace(`Unit ${currentUnit} — `, "") ?? ""}`);
        if (meta?.summary) lines.push(meta.summary);
        lines.push("=".repeat(72));
        lines.push("");
      }

      const lecture = lectureByTopicId.get(topic.id);
      if (!lecture) continue;

      lines.push(`LESSON ${topic.code}: ${topic.title}`);
      lines.push("-".repeat(60));
      lines.push(lecture.body.trim());
      lines.push("");
    }

    // Assignments per unit
    for (let u = 1; u <= 4; u++) {
      const unitAssignments = assignments.filter((a) => a.unitNumber === u);
      if (unitAssignments.length === 0) continue;

      lines.push("");
      lines.push("=".repeat(72));
      lines.push(`UNIT ${u} — PRACTICE SESSIONS`);
      lines.push("=".repeat(72));
      lines.push("");

      for (const assignment of unitAssignments) {
        const kind = assignment.kind.charAt(0).toUpperCase() + assignment.kind.slice(1);
        lines.push(`${kind.toUpperCase()}: ${assignment.title}`);
        if (assignment.instructions) {
          lines.push(assignment.instructions);
        }
        lines.push("");

        const aPrompts = promptsByAssignment.get(assignment.id) ?? [];
        for (let i = 0; i < aPrompts.length; i++) {
          const p = aPrompts[i]!;
          lines.push(`  Q${i + 1}. ${p.prompt}`);
          if (p.guidance) lines.push(`     Guidance: ${p.guidance}`);
          lines.push("");
        }
      }
    }

    lines.push("");
    lines.push("=".repeat(72));
    lines.push("END OF COURSE");
    lines.push("KnowThySelf — Who are you, actually?");
    lines.push("https://knowthyself.replit.app/");
    lines.push("=".repeat(72));

    const text = lines.join("\n");
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="knowthyself-course.txt"');
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(text);
  } catch (err) {
    res.status(500).json({ error: "could not generate download" });
  }
});

export default router;
