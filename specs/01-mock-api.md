# Spec: Mock API (JSON file) + data shape

## Goal

Provide a local HTTP mock server backed by a single JSON file that defines and persists quiz platform data (users, categories, quizzes, attempts). Downstream UI specs consume this API as the only source of quiz catalog and completed attempt history.

## Context and dependencies

- Product: AI Development Quiz App (`CHALLENGE.md`, `AGENTS.md`).
- Stack: React 19 + TypeScript + Vite + Tailwind CSS v4.
- `package.json` already includes `tsx`, `concurrently`, and a `server` script placeholder (`tsx server/index.ts`).
- This is **spec 01** — implement before home, category, create-quiz, and take-quiz UI.
- No authentication. Users are seed records selected in the UI.
- Create-quiz and completed attempts must **append to the JSON file** so data survives server restart.

## Scope

### In

- Design the canonical TypeScript-friendly data shape (documented here and mirrored in `server` types).
- Seed JSON with:
  - ≥3 users
  - ≥2–3 categories (e.g. Agent Fundamentals, Prompt Engineering, Workflow Automation)
  - ≥1 quiz per category, each with ≥5 multiple-choice questions (4 options, one correct, explanation)
- Local HTTP server that reads/writes that JSON file.
- REST endpoints needed by later specs (list below).
- Simulated latency optional; must support loading/error testing (e.g. invalid id → 404).
- CORS enabled for the Vite dev origin.
- npm scripts so agents can run API alone or with the frontend.

### Out

- Real auth, databases, cloud hosting.
- Randomizing question order, leaderboards, Learn Mode.
- Frontend pages (covered in specs 02–05).
- In-progress (unfinished) quiz session persistence — that belongs in take-quiz (client-side); this API stores **completed** attempts only.

## Tasks (in order)

1. Create `server/data/db.json` (or equivalent) with the seed shape below.
2. Create shared types (e.g. `server/types.ts` and/or `src/types/quiz.ts`) matching the shape.
3. Implement `server/index.ts`: load JSON on start; expose endpoints; on mutating requests, update in-memory state and **write synchronously/atomically back to the JSON file**.
4. Wire `npm run server` and optionally `npm run dev:all` (Vite + server via `concurrently`).
5. Document base URL (e.g. `http://localhost:3001`) in a small `server/README` comment or root README note — keep minimal.
6. Manually verify with `curl` (or similar): list users/categories/quizzes, create quiz, create attempt, confirm file updated.

## Verifiable acceptance criteria

- [ ] `npm run server` starts without error and serves JSON over HTTP.
- [ ] `GET /api/users` returns ≥3 users from the seed file.
- [ ] `GET /api/categories` returns ≥2 categories.
- [ ] `GET /api/quizzes?categoryId=<id>` returns only quizzes for that category; each seed quiz has ≥5 questions.
- [ ] `GET /api/quizzes/:id` returns full quiz including questions, options, `correctOptionId`, and `explanation`.
- [ ] `POST /api/quizzes` with a valid body appends a quiz to the JSON file and returns `201` + created resource.
- [ ] `GET /api/attempts?userId=<id>` filters attempts by user.
- [ ] `POST /api/attempts` appends a completed attempt to the JSON file and returns `201`.
- [ ] Unknown ids return `404` with a clear JSON error body (`{ "error": "..." }`).
- [ ] Invalid `POST` bodies return `400` with field-level or message errors (no silent accept).
- [ ] After `POST` quiz or attempt, restarting the server still returns the new data (file persistence).

## Tech notes

### Recommended data shape (`db.json`)

```json
{
  "users": [
    { "id": "user-1", "name": "Alex" }
  ],
  "categories": [
    {
      "id": "cat-agents",
      "slug": "agent-fundamentals",
      "name": "Agent Fundamentals",
      "description": "Core ideas behind AI agents and tool use."
    }
  ],
  "quizzes": [
    {
      "id": "quiz-agents-1",
      "categoryId": "cat-agents",
      "title": "Agent Fundamentals",
      "description": "Test your basics on agent design.",
      "questions": [
        {
          "id": "q1",
          "prompt": "What is an AI agent?",
          "options": [
            { "id": "a", "text": "..." },
            { "id": "b", "text": "..." },
            { "id": "c", "text": "..." },
            { "id": "d", "text": "..." }
          ],
          "correctOptionId": "b",
          "explanation": "..."
        }
      ]
    }
  ],
  "attempts": []
}
```

### Attempt record (completed only)

```ts
interface Attempt {
  id: string
  userId: string
  quizId: string
  score: number
  total: number
  percentage: number
  answers: Array<{
    questionId: string
    selectedOptionId: string
    isCorrect: boolean
  }>
  completedAt: string // ISO 8601
}
```

### Endpoints (contract for UI specs)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/users` | List users for home `<select>` |
| GET | `/api/categories` | List categories |
| GET | `/api/categories/:id` | Single category (404 if missing) |
| GET | `/api/quizzes?categoryId=` | List quizzes; optional filter |
| GET | `/api/quizzes/:id` | Quiz detail + questions |
| POST | `/api/quizzes` | Create quiz (no `userId` / author required) |
| GET | `/api/attempts?userId=` | Attempt history for a user |
| POST | `/api/attempts` | Save completed attempt |

### POST `/api/quizzes` body

- Required: `categoryId`, `title`, `description`, `questions` (length ≥ 5).
- Each question: `prompt`, `options` (exactly 4), `correctOptionId` (must match an option id), `explanation`.
- Server generates `id`s for quiz/questions/options if omitted.
- Created quizzes are available to **all users**.

### Implementation preferences

- Prefer Node built-in `http` or a minimal framework already easy with `tsx` (keep dependencies light unless needed).
- Prefix routes with `/api` to avoid clashing with Vite.
- Use stable string ids (`quiz-…`, `cat-…`, `user-…`).
- Never commit secrets; JSON file is local seed + runtime data.
- Frontend should call this API via `fetch` (base URL from `import.meta.env.VITE_API_URL` defaulting to `http://localhost:3001`).
