# Spec: Take quiz

## Goal

Implement the quiz-taking experience: answer ≥5 multiple-choice questions with immediate correct/incorrect feedback and explanations, progress indicator, inline results after the last question (score, percentage, performance message, missed-question review), retake, and persistence of **completed** attempts to the mock API — without double-counting or skipping under rapid clicks, and without corrupting progress on refresh.

## Context and dependencies

- Depends on **01-mock-api** (`GET /api/quizzes/:id`, `POST /api/attempts`).
- Depends on **02-home-page** selected-user state (required to take a quiz).
- Entry from **03-quizzes-by-category** via `/quizzes/:quizId`.
- Results are **not** a separate route: show a results **section/message on the same page** after the final question.
- Completed attempts must be written to the JSON file via `POST /api/attempts` so home history updates for that user.

## Scope

### In

- Route `/quizzes/:quizId`.
- Load quiz by id; loading / 404 / error states.
- Require selected `userId`; if missing, block taking and prompt to select a user on home.
- Flow states: `loading → in-progress → answered (per question) → results`.
- Per question:
  - Show progress (e.g. Question 2 of 5)
  - Choose one option → lock answer → show correct/incorrect + explanation
  - Next advances exactly once
- After last question: results section with:
  - Score and percentage
  - Score-based performance message (at least 3 bands, e.g. low / mid / high)
  - Review of missed questions (prompt, selected vs correct, explanation)
  - Actions: Retake, Back to category or home
- On reaching results, `POST /api/attempts` once with full answer payload.
- Guards against double submit / double next / double attempt POST.
- Mid-quiz refresh safety: restore in-progress attempt from client persistence (versioned schema) **or** safely reset without corrupting API history — must not invent extra completed attempts.
- Retake clears in-progress state and starts fresh (new attempt on completion).

### Out

- Separate `/results` route.
- Create-quiz form.
- Leaderboard, timer, Learn Mode, randomized order (unless already done elsewhere).
- Editing past attempts.

## Tasks (in order)

1. Add route `/quizzes/:quizId` and page container.
2. Fetch quiz; initialize reducer/state machine for quiz progress.
3. Render question UI + progress; implement answer lock + feedback + Next.
4. Implement results section (same route) with messaging + missed review.
5. `POST /api/attempts` exactly once when entering results; handle failure (show error, allow retry without changing score).
6. Add retake + navigation back.
7. Persist in-progress session in `localStorage` (versioned) keyed by `userId + quizId`; hydrate on load; clear on complete/retake/leave-complete.
8. Manually verify rapid clicks and refresh mid-quiz.

## Verifiable acceptance criteria

- [ ] Opening `/quizzes/:quizId` with a selected user loads the quiz and shows question 1.
- [ ] Without a selected user, the page does not allow answering; user is guided to select a user.
- [ ] Each quiz has ≥5 questions available from API seed or created quizzes.
- [ ] Selecting an answer shows correct/incorrect and the explanation before moving on.
- [ ] Rapid repeated clicks on an option or Next do not skip questions or add extra points.
- [ ] Progress indicator matches the current question index.
- [ ] After the last question, a results section appears on the same page (no hard navigation requirement).
- [ ] Results show score, percentage, and a message that changes with score band.
- [ ] Missed questions are listed for review.
- [ ] Exactly one completed attempt is POSTed per finished run; it appears in home history for that user after refresh.
- [ ] Refresh mid-quiz does not create a completed attempt; in-progress answers either restore or restart cleanly without scoring corruption.
- [ ] Retake starts a new run; finishing again creates a new attempt record.
- [ ] Loading and error states never leave a blank broken view.

## Tech notes

### State machine (explicit transitions)

```
idle → loading → in_progress → question_locked → in_progress → … → results
```

- On answer: if already locked, ignore.
- On next: only from `question_locked`; advance index or go to `results`.
- On results enter: if `attemptSubmitted` flag false → POST → set flag true.

### Scoring

- `score` = count of `isCorrect`; `total` = questions.length; `percentage` = round `(score / total) * 100`.
- Performance bands example: `<50` needs practice, `50–79` solid, `≥80` excellent (copy can vary).

### Attempt POST body

Align with spec 01:

```ts
{
  userId: string
  quizId: string
  score: number
  total: number
  percentage: number
  answers: Array<{ questionId, selectedOptionId, isCorrect }>
  completedAt: string
}
```

### In-progress persistence

- Key e.g. `quiz-progress:v1:${userId}:${quizId}`.
- Store: `{ version, quizId, userId, currentIndex, answers[], locked }`.
- Validate on restore (quiz still exists, question ids match); if invalid, clear and start fresh.
- Do **not** POST to `/api/attempts` until the run is complete.

### Anti double-count

- Disable option buttons after lock.
- Disable Next while transitioning if async.
- Use ref/flag for attempt POST idempotency.

### Files

- `src/pages/take-quiz-page.tsx`
- `src/hooks/use-quiz-session.ts` (or reducer in `src/lib/quiz-session.ts`)
- `src/components/quiz/question-card.tsx`, `progress-bar.tsx`, `results-panel.tsx`

### UX

- Keep feedback visible until Next.
- Results section should be obviously post-quiz (heading + score summary first).
