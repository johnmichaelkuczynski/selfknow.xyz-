# 🏛️ KnowThySelf — Architecture Blueprint

This document is the long-form companion to `README.md`. The README says *what* KnowThySelf is; this says *how it is built*. It is kept in lock-step with the code.

KnowThySelf is the **Voice-Powered Self-Knowledge** artifact in a Replit pnpm monorepo. It shares the monorepo's backend (`artifacts/api-server`), generated API client (`@workspace/api-client-react`), Zod contract (`@workspace/api-zod`), and database (`@workspace/db`) with the other artifacts, but is an independent product with its own curriculum, pages, and analysis pipeline.

---

## 1. 🗺️ Monorepo Placement

```
artifacts/
  speak-course/        # this app — React + Vite frontend (KnowThySelf)
  api-server/          # shared Express backend (serves /api/speaking/*)
lib/
  db/                  # Drizzle schema incl. speaking_* tables
  api-spec/            # OpenAPI source of truth
  api-zod/             # generated Zod validators (server)
  api-client-react/    # generated React Query hooks (client)
```

The frontend is served under the path prefix `/speak-course/`; the backend is served under `/api` by the shared proxy. The frontend talks to the backend through generated hooks (base URL `/api`) and, for diagnostics, through plain `fetch("/api/speaking/...")`.

> Package names, slugs, table prefixes, and route paths intentionally keep their original `speak*` / `speaking_` names. Only the subject, behavior (grade → analyze), and branding changed.

---

## 2. 🗃️ Data Model (`lib/db/src/schema/speaking.ts`)

All tables are prefixed `speaking_` to keep them isolated within the shared database.

- **speaking_topics** — 29 topics across 4 units (`code`, `title`, `unitNumber`, `blurb`, `position`).
- **speaking_lectures** — one lesson per topic (`topicId`, `unitNumber`, `code`, `title`, `body` markdown, `position`).
- **speaking_assignments** — sessions, deep dives, and the capstone (`kind` = `homework | test | capstone`, `title`, `unitNumber`, `instructions`, `position`).
- **speaking_prompts** — the questions inside an assignment (`assignmentId`, `topicId?`, `mode` = `spoken | written`, `prompt`, `targetSeconds?`, `guidance?`).
- **speaking_attempts** — a run at an assignment (`assignmentId`, `status` = `in_progress | submitted`, `startedAt`, `submittedAt?`).
- **speaking_responses** — one analyzed answer per prompt (`attemptId`, `promptId`, `mode`, `status` = `pending | analyzed | failed`, `textAnswer?`, `recordingObjectPath?`, `mediaKind?`, `durationMs?`, `transcript?`, `metrics` jsonb, `headline?`, `interpretation?`, `observations` jsonb (string[] of tells), `errorMessage?`, `analyzedAt?`).
- **speaking_profile** — the single cumulative portrait (`dimensions` jsonb `Array<{ key, label, reading }>`, `synthesis`, `primaryConflict`, `evidenceCount`, `updatedAt`).

Seed data is produced by `artifacts/api-server/src/lib/seedSpeaking.ts`, which is idempotent and runs on server start. The four units are:

1. **The self you present** (topics 1.1–1.7)
2. **How you see the world** (topics 2.1–2.7)
3. **How you relate to others** (topics 3.1–3.7)
4. **Confidence and its mask** (topics 4.1–4.8, where 4.8 is the Capstone)

---

## 3. 🔌 API Surface (`artifacts/api-server/src/routes/speaking.ts`)

All routes are contract-bound: responses are validated with Zod schemas from `@workspace/api-zod` before being sent.

| Method & Path | Purpose |
| --- | --- |
| `GET /api/speaking/overview` | Course overview: units, lessons, assignment summaries, totals. |
| `GET /api/speaking/units/:unitNumber` | One unit's lessons and assignment summaries. |
| `GET /api/speaking/lectures/:lectureId` | A single lesson body (markdown). |
| `GET /api/speaking/assignments/:assignmentId` | Assignment detail with its prompts. |
| `POST /api/speaking/assignments/:assignmentId/start` | Start (or resume) an attempt. |
| `GET /api/speaking/attempts` | List all attempts with status. |
| `GET /api/speaking/attempts/:attemptId` | Full attempt: prompts + analyzed responses. |
| `POST /api/speaking/attempts/:attemptId/responses` | Submit one response (spoken or written) → analyze → rebuild profile. |
| `POST /api/speaking/attempts/:attemptId/submit` | Finalize an attempt. |
| `GET /api/speaking/profile` | The cumulative portrait: dimensions, synthesis, primary conflict, evidence count. |
| `GET /api/speaking/progress` | Journey analytics: answers analyzed, topics covered, attempts, recent activity. |

Diagnostics live in `speakingDiagnostics.ts`:

| Method & Path | Purpose |
| --- | --- |
| `GET /api/speaking/diagnostics/system` | Stack health: env, DB, seed, OpenAI analysis, AssemblyAI, GPTZero. |
| `POST /api/speaking/diagnostics/synthetic-run` | End-to-end analyze + profile-rebuild run, then self-clean. |

---

## 4. 🎤 The Spoken Submission Pipeline

This is the core of KnowThySelf and the part that differs most from a typical text-based reflection tool.

1. **Record (browser).** The attempt runner uses `MediaRecorder` over `getUserMedia` to capture audio (optionally video). It tracks duration and produces a `Blob`.
2. **Request upload URL.** `POST /api/storage/uploads/request-url` returns a presigned `uploadURL` and the canonical `objectPath` (`/objects/<id>`).
3. **Upload.** The browser `PUT`s the blob directly to `uploadURL` with its `Content-Type`.
4. **Submit.** `POST /api/speaking/attempts/:attemptId/responses` with `{ promptId, mode: "spoken", recordingObjectPath, mediaKind, durationMs }`.
5. **Transcribe (server, `lib/speech.ts`).** The server downloads the object, uploads it to **AssemblyAI**, and transcribes with disfluencies on. Word-level timings are turned into delivery metrics: words/min, filler count + rate, pause count + longest pause, fluency proxy, pace-variation proxy.
6. **Analyze (server, `lib/analyze.ts`).** **OpenAI** (via `lib/ai.ts` `chatJson`) receives the prompt, the delivery signals framed explicitly as *tells* (not a score), and the transcript, and returns `headline`, `interpretation`, and `observations[]`.
7. **Rebuild profile (server, `lib/profile.ts`).** After each new reading, the cumulative portrait is recomputed from all `analyzed` responses across the nine dimensions; when a capstone answer is present, it also names the `primaryConflict`.
8. **Persist + respond.** The analyzed response is stored and returned. On any upstream failure the response is stored as `failed` and the route returns **502** — never a fabricated reading.

Written reflections skip steps 1–5: the textarea content goes straight to the analyzer with no delivery metrics.

Playback of a stored recording uses `GET /api/storage/objects/<id>` as the media `src`.

---

## 5. 🧠 The Analysis & Profile Layer

Two pure, fail-loud modules turn raw answers into self-knowledge:

- **`lib/analyze.ts` — per-answer reading.** A candid system prompt instructs the model to tell the speaker something *true*, never to grade or flatter, and to ground every claim in specific words or delivery. For spoken answers the measured signals are passed in as interpretable tells (hesitation, avoidance, rehearsed confidence, detachment). Returns `{ headline, interpretation, observations[] }`; throws if the model returns no usable interpretation.
- **`lib/profile.ts` — cumulative portrait.** Gathers every `analyzed` response (with its prior reading and tells) and synthesizes ONE honest portrait across nine fixed dimensions — `career`, `selfConception`, `worldview`, `relationships`, `confidence`, `insecurities`, `strengths`, `growthAreas`, `distinctiveness`. Before the capstone, `primaryConflict` is `null`; once a capstone answer exists, the model names the central tension and ties the dimensions into a 5–8 sentence synthesis. The result is upserted into the single `speaking_profile` row.

---

## 6. 🖥️ Frontend (`artifacts/speak-course/src`)

React + Vite + wouter + React Query + shadcn/ui, routed under `import.meta.env.BASE_URL`.

- `/` — Course: overview, units, KPIs, recent activity.
- `/units/:unitNumber` — Unit's lessons and assignments.
- `/lectures/:lectureId` — Lesson reading view (markdown).
- `/assignments/:assignmentId` — Assignment detail + start.
- `/attempts/:attemptId` — Attempt runner: record/write per prompt, submit, see the candid reading (headline + interpretation + observations), finalize.
- `/attempts` — Past reflections.
- `/profile` — Your Portrait: cumulative dimensions, synthesis, and capstone primary conflict.
- `/progress` — Journey analytics.
- `/diagnostics` — Operator self-tests.

All data flows through generated hooks from `@workspace/api-client-react`; no shape is hand-written on the client.

---

## 7. 🔐 Configuration & Secrets

Server-side only (never exposed to the browser):

- `DATABASE_URL` — external Postgres (Neon).
- `ASSEMBLYAI_API_KEY` — transcription.
- `OPENAI_API_KEY` — analysis and profile synthesis (via the OpenAI integration).
- `GPTZERO_API_KEY` — surfaced in diagnostics as a connectivity check only.
- Object storage: `DEFAULT_OBJECT_STORAGE_BUCKET_ID`, `PRIVATE_OBJECT_DIR`, `PUBLIC_OBJECT_SEARCH_PATHS`.

---

## 8. ⚖️ Failure Philosophy

KnowThySelf is explicit when it fails. Transcription and analysis are real network calls to real providers; when they fail, the user sees an error and can retry, the response is marked `failed`, and the API returns a non-200. There are no silent fallbacks that invent a reading — an interpretation in KnowThySelf always corresponds to a real analysis of a real answer.
