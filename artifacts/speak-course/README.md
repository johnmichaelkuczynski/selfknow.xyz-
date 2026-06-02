# 🪞 KnowThySelf — Voice-Powered Self-Knowledge

**The Spoken-First Self-Inquiry Studio — A Four-Unit Course Where You Answer Honest Questions Out Loud and an AI Tells You Something True About Yourself**

---

## 🧩 Overview

KnowThySelf is a self-paced, single-user web course that walks one person through a structured month of self-inquiry — read, prompted, and interpreted by AI, with most answers performed **out loud**. Instead of typing tidy journal entries about who you wish you were, you step up to the mic, answer a probing question in your own voice, and get a candid, perceptive reading of what your answer — and the *way* you gave it — actually reveals.

Read the short lesson, sit with the prompt, record your spoken answer, and submit sessions, deep dives, and a final capstone that are transcribed and **analyzed** by AI. Every answer is read on two levels — *what* you said and *how* you said it — and woven into a cumulative portrait of yourself that sharpens as the course goes on, culminating in the one tension you are really trying to resolve.

This is not a grader and not a flatterer. It is a mirror that talks back honestly.

---

## 🎙️ What It Does

- **Four-Unit Self-Inquiry Curriculum** — A complete arc across 29 topics: the self you present, how you see the world, how you relate to others, and confidence and its mask — ending in a capstone that names your primary conflict. Each unit ships with a short lesson per topic, a session, and a deep dive.
- **Spoken-First Answers** — Most prompts are answered out loud. You record audio (or video) directly in the browser, and on submit the recording is transcribed and read — no typing required.
- **Candid Per-Answer Interpretation** — Every response returns a one-sentence **headline**, a 3–5 sentence **interpretation** (what the answer suggests about how you think, what you value, what you protect, or where you are not quite level with yourself), and a list of concrete **observations** — specific tells tied to your actual words or delivery.
- **Delivery Read as Tells, Not a Score** — Each recording yields measured signals — words per minute, filler-word count and rate, pause count and longest pause, fluency and pace-variation proxies — and the analyst reads them as evidence of *where the discomfort or conviction lives*, never as a grade.
- **A Cumulative Portrait That Builds** — Across nine dimensions — career & direction, self-conception, worldview & values, how you relate to others, confidence (genuine vs. performed), insecurities & what you protect, real strengths, what to work on, and what makes you distinctive — KnowThySelf synthesizes one honest picture of you from the whole body of your answers, and rebuilds it as you add more.
- **A Capstone That Names the Conflict** — Once you reach the capstone, the portrait names your **primary conflict** — the central tension running underneath everything — and ties the dimensions into one cohesive synthesis.
- **Lesson + Prompt Loop** — Read the lesson for any topic, then move straight into the prompt that puts it to you, so the idea and your honest answer stay tied together.
- **Live Journey Analytics** — Answers analyzed, topics covered, attempts taken, and a recent-activity feed — so progress through your own portrait is visible at a glance.
- **Operator Diagnostics** — Two one-click self-tests verify the entire stack — database, OpenAI analysis, AssemblyAI transcription, GPTZero, object storage, and the full record → transcribe → analyze → profile loop — before you trust a session.

---

## ⚙️ Technical Features

- **Spoken Submission Pipeline** — The browser records with `MediaRecorder`, requests a presigned upload URL, PUTs the blob to object storage, then submits the object path. The server downloads the recording, transcribes it via **AssemblyAI** (with disfluencies on), derives delivery metrics from word-level timings, and produces a candid reading via **OpenAI** (through the shared `lib/ai.ts` `chatJson` helper).
- **Analysis, Not Grading** — There are no scores, letter grades, or pass/fail marks. The per-answer analyzer returns a `headline`, `interpretation`, and `observations[]`; the profile synthesizer returns cumulative `dimensions`, a `synthesis`, and — after the capstone — a `primaryConflict`.
- **Fail-Loud Reading** — If transcription or analysis fails, the response is stored as `failed` and the API returns **502** — the system never fabricates a transcript or an interpretation. A failure is surfaced as a failure, never papered over with a silent fallback.
- **Backend-Only Keys** — `ASSEMBLYAI_API_KEY`, `GPTZERO_API_KEY`, and every other provider key live only on the server; the browser never sees them.
- **Contract-First API** — A single OpenAPI document is the source of truth; React Query hooks for the UI and Zod validators for the server are generated from it, so request and response shapes can't drift between client and server — both come from the same spec.
- **Two Diagnostic Self-Tests** —
  - **System** (`GET /api/speaking/diagnostics/system`): ordered checks for environment, database round-trip, course-seed integrity, OpenAI analysis, AssemblyAI authentication, and GPTZero connectivity. Each step returns pass/fail, timing, and a raw error string.
  - **Synthetic-Student** (`POST /api/speaking/diagnostics/synthetic-run`): starts a fresh attempt, runs a synthetic answer through the real analyzer, persists it as `analyzed`, rebuilds the cumulative profile, verifies the profile reflects the run, then cleans itself up and rebuilds again — an end-to-end stack proof in one click.

---

## 🎓 Designed For

- **Self-Learners & The Reflective:** A complete one-month self-inquiry course with spoken practice and candid AI interpretation — no therapist, coach, or journal required.
- **Coaches & Facilitators:** A working reference for AI-led reflective coursework that reads *delivery*, not just text, and builds a portrait over time.
- **Product & Engineering Teams:** A reference implementation of a record → upload → transcribe → analyze → synthesize pipeline, contract-first full-stack architecture, and self-diagnostic operator tooling in a Replit pnpm monorepo.

---

## 💡 Core Idea

Most self-knowledge tools either grade you or flatter you. KnowThySelf does neither — it *listens*.

It gives you an honest question, hears your actual voice, reads what you emphasize and what you rush past, and hands back a true thing about yourself you may not have said directly. Answer after answer, those readings compound into one cumulative portrait — and at the capstone, into the single conflict you are really trying to resolve.

**KnowThySelf — where the question, the microphone, and an honest mirror all live in one room.**
