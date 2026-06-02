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

- **`/storage/objects/*path` serves recordings with authz commented out** — accepted single-user tradeoff matching qr-course; revisit only if multi-user.

- **video-js scaffold tsc noise:** `lib/video/hooks.ts`, `animations.ts`, `main.tsx` have pre-existing `window`/`document`/framer-motion `ease` errors. Scaffold-level, do NOT modify; video artifacts run via Vite, not tsc. Verify your own files are clean via `git diff` instead of chasing these.
