# AGENTS.md

Guidance for AI agents working in this repo.

## Project

Build the **AI Development Quiz App** described in `CHALLENGE.md`: a small quiz platform for AI software development concepts (agent design, prompt engineering, workflow automation).

Stack: **React 19 + TypeScript + Vite + Tailwind CSS v4**.

## Product requirements (must ship)

- **Browse/start** — landing copy, quiz categories, start a quiz
- **Take quiz** — ≥5 multiple-choice questions per quiz; immediate correct/incorrect + explanation; progress indicator; retake
- **Results** — score + percentage, score-based message, review missed questions
- **Progress** — attempt history and scores that persist across sessions

Use a **mock API** for quiz data (local JSON/module is fine). You own the data shape and component/state design.

## Non-negotiable correctness

These fail often on happy-path UIs — verify by interacting with the app:

1. **No double-count / skip** — rapid answer or "Next" clicks must not corrupt score or advance twice
2. **Refresh-safe** — mid-quiz refresh or return later must not corrupt persisted progress
3. **Loading / empty / error** — never leave blank or broken views while data loads or fails

## Implementation conventions

- Prefer functional components and typed props; keep quiz state transitions explicit (idle → loading → in-progress → answered → results)
- Guard against duplicate submissions (disable controls or ignore events after an answer is locked)
- Persist deliberately (e.g. `localStorage`) with a versioned schema; restore only valid in-progress attempts
- Colocate feature code under clear folders (`components/`, `hooks/`, `data/`, `lib/`) rather than dumping everything in `App.tsx`
- Style with Tailwind utility classes; keep UI simple, consistent, and readable
- Handle form validation and user feedback for any inputs you add

## Out of scope unless asked

Stretch items (profile, leaderboard, daily challenge, randomized order, Learn Mode) are optional — finish the core flow first.

## Commands

```bash
nvm use 24   # Node 24+ required
npm run dev
npm run build
npm run lint
```

Do not commit secrets. Do not submit `node_modules` or build artifacts in the challenge zip.
