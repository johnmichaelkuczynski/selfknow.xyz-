# 🪞 KnowThySelf — Voice-Powered Self-Knowledge

**The Spoken-First Self-Inquiry Studio — A Four-Unit Course Where You Answer Honest Questions Out Loud and an AI Tells You Something True About Yourself**

---

## 🧩 Overview

KnowThySelf is a self-paced, single-user web course that walks one person through a structured month of self-inquiry — read, prompted, and interpreted by AI, with most answers performed **out loud**. Instead of typing tidy journal entries about who you wish you were, the user steps up to the mic, answers a probing question in their own voice, and gets a candid, perceptive reading of what the answer — and the *way* it was given — actually reveals.

Read the short lesson, sit with the prompt, record a spoken answer, and submit sessions, deep dives, and a capstone that are transcribed and **analyzed** by AI — read on both content **and** delivery, woven into a cumulative portrait that sharpens across the course and, at the capstone, names the one conflict the person is really trying to resolve. This is analysis, not grading — and a mirror, not a flatterer.

---

## 🗂️ Monorepo Layout

This is a pnpm workspace. The deployable artifacts:

| Artifact | Slug | Role |
| --- | --- | --- |
| `@workspace/api-server` | `api-server` | Express API mounted at `/api`. Owns the DB, object storage, AssemblyAI transcription, OpenAI analysis, and diagnostics. |
| `@workspace/speak-course` | `speak-course` | User-facing KnowThySelf web app — the actual course. Served at the root (`/`). |
| `@workspace/speak-course-demo` | `speak-course-demo` | Screencast-style product demo video (with audio), exported as MP4 from the preview pane. |
| `@workspace/speak-course-marketing` | `speak-course-marketing` | Marketing / promo video for the product (with audio). |

Shared contracts and libraries live in `lib/` (OpenAPI spec, generated hooks/validators, etc.). See `artifacts/speak-course/README.md` and `artifacts/speak-course/BLUEPRINT.md` for product and architecture detail.

> Package names, slugs, table prefixes (`speaking_`), and route paths intentionally keep their original `speak*` names. Only the subject, behavior (grade → analyze), and branding changed.

---

## ⚙️ Key Technical Notes

- **Spoken submission pipeline:** browser records with `MediaRecorder` → presigned upload URL → PUT to object storage → submit object path. Server transcribes via **AssemblyAI**, derives delivery metrics, and produces a candid reading via **OpenAI** (the shared `lib/ai.ts` `chatJson` helper) — then rebuilds the cumulative profile.
- **Analysis, not grading:** there are no scores or letter grades. Each answer returns a `headline`, `interpretation`, and `observations[]`; the cumulative profile returns `dimensions`, a `synthesis`, and — after the capstone — a `primaryConflict`. Delivery metrics are read as *tells*, never as a score.
- **Fail-loud reading:** if transcription or analysis fails, the response is stored as `failed` and the API returns **502** — never a fabricated interpretation.
- **GPTZero is diagnostics-only** here (a connectivity check), not a per-submission detector — this is an intentional, documented scope decision, not a gap.
- **Contract-first API:** one OpenAPI document is the source of truth; React Query hooks and Zod validators are generated from it.
- **Backend-only keys:** all provider keys live on the server; the browser never sees them.
- **Database:** external Postgres (Neon) via `DATABASE_URL`; schema is pushed there and the course is seeded idempotently on boot.

---

## 👤 User Preferences

- Caps in requests are for emphasis, not literal instructions.
- Keep documentation polished and in the emoji-section-header style used in this README.
