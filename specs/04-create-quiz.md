# Spec: Create quiz

## Goal

Ship a public (no auth) Create Quiz page where anyone can compose a multiple-choice quiz and persist it via `POST /api/quizzes` to the mock JSON file so every user can take it afterward.

## Context and dependencies

- Depends on **01-mock-api** (`GET /api/categories`, `POST /api/quizzes` with file persistence).
- Route: `/quizzes/create`.
- Linked from home (spec 02). New quizzes must show under **03-quizzes-by-category**.
- **No selected user required** to create. Do not send `userId` / author unless you optionally store it later — default is no author field.
- Form validation and user feedback are required (`CHALLENGE.md` / `AGENTS.md`).

## Scope

### In

- Create-quiz form page at `/quizzes/create`.
- Fields:
  - Category (select from API categories)
  - Title, description
  - Exactly **≥5** questions (UI should require at least 5 before submit)
  - Per question: prompt, 4 option texts, which option is correct, explanation
- Client-side validation with field-level messages.
- Submit → `POST /api/quizzes` → on success, navigate to the category page or home with confirmation.
- Loading/submitting disabled state; API error display.
- Link back to home.

### Out

- Authentication / ownership / edit/delete quiz.
- Rich text, images, or non-multiple-choice types.
- Draft autosave.
- Take-quiz UI.

## Tasks (in order)

1. Add route `/quizzes/create` and page component.
2. Fetch categories for the category select; handle load/error.
3. Build dynamic questions editor (add question until ≥5; allow more than 5 if simple).
4. Implement validation rules (see Tech notes).
5. POST to API; map client form → API body (`correctOptionId` matching generated option ids).
6. On `201`, redirect to `/categories/:categoryId` (or `/`) and show success feedback.
7. On `400`/`500`, keep form data and show error message.

## Verifiable acceptance criteria

- [ ] `/quizzes/create` renders without requiring a selected user.
- [ ] Category options come from the mock API.
- [ ] User cannot submit with fewer than 5 questions (validation message shown).
- [ ] User cannot submit if any question lacks prompt, 4 options, a correct choice, or explanation.
- [ ] Successful submit returns created quiz and persists in `db.json` (survives server restart).
- [ ] New quiz appears in `/categories/:categoryId` for its category.
- [ ] Any logged-in/selected user (and later any user) can start that quiz from the category page.
- [ ] Submit button disables while request in flight (no duplicate creates from double-click).
- [ ] API/network failure shows an error; form is not wiped silently.
- [ ] Basic empty/invalid field feedback is visible before or on submit.

## Tech notes

### Validation rules

- `title`: required, trimmed, min length ≥ 3.
- `categoryId`: required, must be one of fetched categories.
- `description`: required, trimmed.
- `questions.length >= 5`.
- Each question: non-empty `prompt`; exactly 4 options with non-empty text; exactly one `correctIndex` / selected correct option; non-empty `explanation`.

### Payload mapping

Generate stable option ids client-side (`a`–`d` or uuids) and set `correctOptionId` accordingly so the server shape matches spec 01.

### UX

- Prefer a simple vertical form; “Add question” button; show question numbers.
- Disable submit while `status === 'submitting'`.
- Optional: start with 5 empty question slots to reduce clicks.

### Files

- `src/pages/create-quiz-page.tsx`
- `src/components/quiz/quiz-form.tsx` (and small field components if needed)
- Reuse `src/lib/api.ts` `createQuiz(body)`.

### Stack notes

- React Hook Form is allowed by project patterns but not mandatory; controlled state is fine if clearer for dynamic questions.
- Tailwind for layout; keep styling consistent with home/category pages.
