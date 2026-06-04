---
name: KnowThySelf (speak-course) design decisions
description: Intentional scope decisions for the speak-course app (now "KnowThySelf — Voice-Powered Self-Knowledge") so reviews don't re-flag them as gaps.
---

# KnowThySelf (speak-course) — intentional scope decisions

`speak-course` (user app), `speak-course-demo` + `speak-course-marketing` (videos), shared `api-server`. Originally "Podium" (public-speaking, grading); migrated in place to "KnowThySelf" (self-knowledge, ANALYSIS not grading). Package names, slugs, and `speaking_*` table prefixes are intentionally KEPT.

- **AI is OpenAI analysis, NOT Anthropic grading.** Per-answer reading = `{headline, interpretation, observations[]}` (`lib/analyze.ts`); cumulative profile across 9 fixed dimensions + `synthesis` + capstone `primaryConflict` (`lib/profile.ts`), via shared `lib/ai.ts chatJson`. No scores/grades anywhere. Anthropic was fully removed. **Why:** an earlier rev graded via Anthropic; reviews/docs that say "grading"/"Anthropic" are stale.

- **GPTZero is diagnostics-only here, NOT submission-time detection.** Only a System-Diagnostic connectivity check; never in the submit pipeline. **Why:** code review assumes qr-course parity and reports "GPTZero not integrated into submission" as a blocking gap — it is NOT, it is documented design. **How to apply:** confirm the spec actually asks for per-submission detection before "fixing" it.

- **Submission pipeline returns 502 on AI failure** (transcription or analysis) and persists a `failed` response row — by design, surfaced as an explicit failure rather than a silent fabricated reading.

- **`profile.ts` omits dimensions the model leaves empty** rather than inventing filler. The model reliably returns all 9, so this is a no-op in practice; do NOT "fix" it by forcing placeholder readings — that would violate the fail-loud/no-fabrication principle.

- **Synthetic-run diagnostic proves the analyze→profile→cleanup path end-to-end but writes the answer DB-direct** (no real audio upload/transcription). Accepted tradeoff: a real spoken E2E needs a fixture audio upload. Architect re-flags this every review; it is a follow-up, not a defect.

- **Recordings are stored in Postgres, NOT object storage.** The browser POSTs raw audio/video bytes to `POST /api/speaking/recordings` (route-level `express.raw`, audio/video MIME only, 50MB cap) → stored in `speaking_recordings` (`bytea` via drizzle `customType`) → returns `recordingObjectPath = "db:<uuid>"`. `transcribeRecording()` loads `db:` paths from the DB (legacy non-`db:` paths still fall back to object storage). Playback: `GET /api/speaking/recordings/:token` (frontend `recordingSrc()` maps `db:` → this endpoint, else `/api/storage…`). **Why:** Replit object storage is permanently broken in this forked workspace (stale inherited bucket secrets → empty credential token → 500 "Failed to generate upload URL"); routing around it was the only fully self-serviceable fix. **How to apply:** do NOT reintroduce the presigned-URL upload flow; the binary upload/serve endpoints intentionally live OUTSIDE the OpenAPI/Orval contract-first client (raw `fetch` + `<audio src>`) because binary bodies don't fit generated Zod hooks — this is a deliberate, documented deviation, not drift.

- **`/storage/objects/*path` serves recordings with authz commented out** — accepted single-user tradeoff matching qr-course; revisit only if multi-user. NOTE: this legacy GCS path is now bypassed for new recordings (see DB-backed storage above).

- **Prompt answering is FREE-FORM, not sequential — this is a hard user requirement.** `AttemptRunner.tsx` renders every prompt as a card in one list; each is answered/re-answered INLINE via `startAnswer(promptId)` (sets active, clears `recordedBlob`, prefills `writtenAnswer` from existing textAnswer) and `cancelAnswer()`. Submit handlers take an explicit `promptId`; on success they only reset to overview if the user hasn't switched prompts mid-submit (`setActivePromptId(prev => prev === promptId ? null : prev)`). Re-record/Edit buttons on answered cards reactivate that prompt; backend `POST …/responses` upserts (deletes prior (attempt,prompt) row first), so resubmission just works. **Why:** user explicitly demanded answering in ANY order + re-recording any answer; the earlier auto-advance/auto-select-first-unanswered flow (a `useEffect` + "find next in order" after refetch) was rejected as confusing and forcing order. **How to apply:** do NOT reintroduce auto-advance, an auto-select-first-unanswered `useEffect`, or a single global "active prompt" card separate from the list; keep per-prompt inline answering with no forced ordering.

- **video-js scaffold tsc noise:** `lib/video/hooks.ts`, `animations.ts`, `main.tsx` have pre-existing `window`/`document`/framer-motion `ease` errors. Scaffold-level, do NOT modify; video artifacts run via Vite, not tsc. Verify your own files are clean via `git diff` instead of chasing these.
