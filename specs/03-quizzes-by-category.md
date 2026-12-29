# Spec: Quizzes by category

## Goal

Provide a dedicated route that lists all quizzes for a chosen category and lets the user start a quiz (navigating to the take-quiz route). Enforce that starting a quiz requires a selected user.

## Context and dependencies

- Depends on **01-mock-api** (`GET /api/categories/:id`, `GET /api/quizzes?categoryId=`).
- Depends on **02-home-page** for routing shell and selected-user state.
- Route: `/categories/:categoryId`.
- Starting a quiz goes to `/quizzes/:quizId` (spec 05).
- Created quizzes (spec 04) must appear here after POST + refresh/refetch.

## Scope

### In

- Page that loads category metadata and its quizzes.
- Display category name + short description.
- List each quiz (title, description, question count).
- Primary action per quiz: **Start** (or equivalent) → `/quizzes/:quizId`.
- If no user is selected, allow browsing the list but block Start with clear feedback (inline message or prompt to go home and select a user).
- Loading / empty (no quizzes) / error / unknown category (404) states.
- Link back to home.

### Out

- Quiz-taking flow, scoring, explanations (spec 05).
- Create-quiz form (spec 04) — optional secondary link to create is fine but not required.
- Filtering/search/sort beyond “all quizzes in this category”.
- Randomized order.

## Tasks (in order)

1. Add route `/categories/:categoryId` and page component.
2. Read `categoryId` from the URL; fetch category + quizzes in parallel.
3. Render list UI with Start actions.
4. Gate Start on selected `userId`; show validation/feedback when missing.
5. Handle 404 category and empty quiz lists explicitly.
6. Ensure new quizzes from the API show up after navigation or refetch (no stale-only hard-code).

## Verifiable acceptance criteria

- [ ] Navigating from home category link opens `/categories/:categoryId` with that category’s name.
- [ ] Only quizzes with matching `categoryId` are listed.
- [ ] Each listed quiz shows title and enough info to choose it (description and/or question count).
- [ ] With a user selected, Start navigates to `/quizzes/:quizId`.
- [ ] Without a user selected, Start does not begin a quiz; user sees a clear message to select a user first.
- [ ] Unknown `categoryId` shows a not-found/error state with a way back home.
- [ ] Category with zero quizzes shows an empty state (not a blank page).
- [ ] Loading state is shown while data fetches.
- [ ] A quiz created via POST for this category appears in the list after reload/refetch.

## Tech notes

- File suggestions: `src/pages/category-quizzes-page.tsx`, `src/components/quiz/quiz-list-item.tsx`.
- Use the shared API client from spec 02.
- Question count = `quiz.questions.length` from list payload; if list endpoint omits questions for size, either include `questionCount` in API list DTO (preferred) or return full questions — update mock API consistently if you add `questionCount`.
- Keep guards simple: `if (!selectedUserId) { setFeedback(...); return }`.
- Do not double-fetch in a loop; fetch on `categoryId` change.
