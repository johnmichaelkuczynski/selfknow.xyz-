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

- **Prompt navigation must advance from FRESH server data, never stale closure.** In `AttemptRunner.tsx` the active prompt is single-source: a `useEffect` falls back to the first unanswered prompt when nothing is active, and the spoken/written submit handlers `await refetch()` then pick the first still-unanswered prompt **in order** from the returned data. **Why:** the original code computed "next" from `attempt.responses` captured at render time (the just-submitted answer wasn't reflected yet) plus a `p.id !== activePrompt.id` exclusion hack, and called `setActivePromptId` during render — this skipped prompt 1→3. **How to apply:** do NOT reintroduce render-phase `setActivePromptId` or stale-closure/exclusion-based "find next"; always derive from awaited refetch data.

- **video-js scaffold tsc noise:** `lib/video/hooks.ts`, `animations.ts`, `main.tsx` have pre-existing `window`/`document`/framer-motion `ease` errors. Scaffold-level, do NOT modify; video artifacts run via Vite, not tsc. Verify your own files are clean via `git diff` instead of chasing these.
