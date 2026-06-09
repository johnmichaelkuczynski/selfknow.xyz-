import {
  pgTable,
  serial,
  integer,
  text,
  timestamp,
  jsonb,
  customType,
  unique,
} from "drizzle-orm/pg-core";

// Postgres BYTEA column — stores raw binary (e.g. recorded audio bytes).
const bytea = customType<{ data: Buffer; default: false }>({
  dataType() {
    return "bytea";
  },
});

export const speakingTopicsTable = pgTable("speaking_topics", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  title: text("title").notNull(),
  unitNumber: integer("unit_number").notNull(),
  blurb: text("blurb"),
  position: integer("position").notNull().default(0),
});

export const speakingLecturesTable = pgTable("speaking_lectures", {
  id: serial("id").primaryKey(),
  topicId: integer("topic_id")
    .notNull()
    .references(() => speakingTopicsTable.id, { onDelete: "cascade" }),
  unitNumber: integer("unit_number").notNull(),
  code: text("code").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  position: integer("position").notNull().default(0),
});

export const speakingAssignmentsTable = pgTable("speaking_assignments", {
  id: serial("id").primaryKey(),
  kind: text("kind").notNull(), // homework | test | capstone
  title: text("title").notNull(),
  unitNumber: integer("unit_number").notNull(),
  position: integer("position").notNull().default(0),
  instructions: text("instructions"),
});

export const speakingPromptsTable = pgTable("speaking_prompts", {
  id: serial("id").primaryKey(),
  assignmentId: integer("assignment_id")
    .notNull()
    .references(() => speakingAssignmentsTable.id, { onDelete: "cascade" }),
  topicId: integer("topic_id").references(() => speakingTopicsTable.id),
  position: integer("position").notNull().default(0),
  mode: text("mode").notNull(), // spoken | written
  prompt: text("prompt").notNull(),
  targetSeconds: integer("target_seconds"),
  rubric: text("rubric"),
  guidance: text("guidance"),
});

export const speakingAttemptsTable = pgTable("speaking_attempts", {
  id: serial("id").primaryKey(),
  // Clerk user id — the person who owns this attempt. Course content is shared,
  // but every attempt (and everything under it) is private to one user.
  userId: text("user_id").notNull(),
  assignmentId: integer("assignment_id")
    .notNull()
    .references(() => speakingAssignmentsTable.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("in_progress"), // in_progress | submitted
  startedAt: timestamp("started_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
});

export const speakingResponsesTable = pgTable("speaking_responses", {
  id: serial("id").primaryKey(),
  // Denormalized owner id (also derivable via attempt) so per-user reads of
  // responses — profile evidence, progress — can filter without a join.
  userId: text("user_id").notNull(),
  attemptId: integer("attempt_id")
    .notNull()
    .references(() => speakingAttemptsTable.id, { onDelete: "cascade" }),
  promptId: integer("prompt_id")
    .notNull()
    .references(() => speakingPromptsTable.id, { onDelete: "cascade" }),
  mode: text("mode").notNull(), // spoken | written
  status: text("status").notNull().default("pending"), // pending | analyzed | failed
  textAnswer: text("text_answer"),
  recordingObjectPath: text("recording_object_path"),
  mediaKind: text("media_kind"), // audio | video
  durationMs: integer("duration_ms"),
  transcript: text("transcript"),
  metrics: jsonb("metrics"),
  // Analysis (not grading): a candid reflected reading of what the answer reveals.
  headline: text("headline"),
  interpretation: text("interpretation"),
  observations: jsonb("observations"), // string[] of specific tells/signals
  errorMessage: text("error_message"),
  analyzedAt: timestamp("analyzed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Raw recorded audio bytes, stored directly in Postgres so the app does not
// depend on external object storage. Referenced by responses via the synthetic
// path token `db:<token>` in recording_object_path.
export const speakingRecordingsTable = pgTable("speaking_recordings", {
  id: serial("id").primaryKey(),
  // Owner id — checked on playback so one user can never fetch another's audio.
  userId: text("user_id").notNull(),
  token: text("token").notNull().unique(),
  mimeType: text("mime_type").notNull(),
  byteSize: integer("byte_size").notNull(),
  data: bytea("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// AI-generated starter questions for a lecture's tutor chat. Curriculum-derived
// (shared across all users, so no userId) and cached here so the questions are
// generated once per lecture and reused. One row per lecture (lectureId unique).
export const speakingLectureStartersTable = pgTable(
  "speaking_lecture_starters",
  {
    id: serial("id").primaryKey(),
    lectureId: integer("lecture_id")
      .notNull()
      .unique()
      .references(() => speakingLecturesTable.id, { onDelete: "cascade" }),
    questions: jsonb("questions").notNull(), // string[]
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
);

// Per-user, profile-aware starter questions for a lecture's tutor chat. Unlike
// speaking_lecture_starters (curriculum-shared), these embody what the course
// has learned about THIS user from their earlier answers. Cached per
// (userId, lectureId) and regenerated when the user's evidenceCount advances,
// so the questions keep up with the evolving profile.
export const speakingPersonalStartersTable = pgTable(
  "speaking_personal_starters",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    lectureId: integer("lecture_id")
      .notNull()
      .references(() => speakingLecturesTable.id, { onDelete: "cascade" }),
    questions: jsonb("questions").notNull(), // string[]
    // The profile evidenceCount these were generated against; a change means
    // the user has answered more and the starters should be regenerated.
    evidenceCount: integer("evidence_count").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    userLecture: unique("speaking_personal_starters_user_lecture").on(
      t.userId,
      t.lectureId,
    ),
  }),
);

// Per-user cumulative self-knowledge profile, rebuilt as that user's answers
// accrue. One row per user (userId unique).
export const speakingProfileTable = pgTable("speaking_profile", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull().unique(),
  dimensions: jsonb("dimensions"), // Array<{ key, label, reading }>
  synthesis: text("synthesis"),
  primaryConflict: text("primary_conflict"),
  evidenceCount: integer("evidence_count").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
