# Spec: Home page

## Goal

Build the landing/home route that explains the app, lets the visitor select a user from the mock API, and — once a user is selected — shows create-quiz entry, attempt history + scores, and navigation into quizzes by category.

## Context and dependencies

- Depends on **01-mock-api** (`GET /api/users`, `GET /api/categories`, `GET /api/attempts?userId=`).
- Routes (React Router): `/` is this page; links to `/quizzes/create`, `/categories/:categoryId`, and later `/quizzes/:quizId`.
- Product copy should introduce the AI Development Quiz App (agent design, prompt engineering, workflow automation).
- Selected user is required later for **take quiz**; create quiz does **not** require a user.
- Attempt history is loaded from the mock API (completed attempts only).

## Scope

### In

- Route `/` with clear landing explanation.
- User `<select>` populated from `GET /api/users` (seed users only — no create-user UI).
- Persist the selected `userId` in client state (and restore on refresh, e.g. `localStorage` key for selected user only).
- When **no user** selected: show landing + user select + categories overview (browse still allowed); hide attempt history; allow link to create quiz.
- When **user selected**, show:
  1. CTA / link to **Create quiz** (`/quizzes/create`)
  2. **Attempt history + scores** (progress over time) for that user
  3. **Categories** with links to quizzes-by-category (`/categories/:categoryId`)
- Loading, empty, and error UI for users/categories/attempts fetches (no blank/broken views).
- Basic consistent Tailwind styling aligned with the rest of the app.

### Out

- Taking a quiz UI (spec 05).
- Create-quiz form fields (spec 04) — home only links there.
- Full category quiz list page details beyond a summary + link (spec 03).
- Auth, profiles, leaderboards.

## Tasks (in order)

1. Add React Router and route shell (`/`, plus placeholders for other routes if not yet built).
2. Add a small API client helper (`src/lib/api.ts`) using `VITE_API_URL`.
3. Fetch and render users into a `<select>`; wire selection + persist selected `userId`.
4. Fetch categories; render list/section with links to `/categories/:categoryId`.
5. When `userId` is set, fetch `GET /api/attempts?userId=` and render history (quiz title or id, score, percentage, date).
6. Add Create quiz CTA (visible especially after user select; may also be visible without user since create does not require one — prefer always visible but emphasize after select per product notes).
7. Handle loading / empty attempts / API errors with retry or clear messages.
8. Replace Vite scaffold content in `App.tsx` with the router layout.

## Verifiable acceptance criteria

- [ ] Visiting `/` shows app name/purpose and a user select field.
- [ ] User options come from the mock API (not hard-coded in the component).
- [ ] Selecting a user persists across refresh (same user still selected).
- [ ] With a user selected, attempt history for that user is shown (or an explicit empty state if none).
- [ ] Scores show at least score and percentage (and timestamp when available).
- [ ] Categories are listed and each navigates to `/categories/:categoryId`.
- [ ] Create quiz control navigates to `/quizzes/create`.
- [ ] While users/categories load, a loading state is visible (not a blank page).
- [ ] If the API is down, an error message is shown (not a crash/blank screen).
- [ ] Switching users reloads that user’s attempt history only.

## Tech notes

- Colocate under `src/components/home/` or `src/pages/home-page.tsx`.
- Prefer functional components + typed props; keep fetch state explicit (`idle | loading | success | error`).
- Selected user: Context or lightweight store (Zustand if already adopted; otherwise React Context + `localStorage`).
- Attempt rows should resolve quiz titles via cached quizzes list or by joining `quizId` — if title missing, show quiz id temporarily; prefer including title by fetching quizzes once.
- Do not block category browsing on user selection.
- Accessibility: label the `<select>` (`htmlFor` / `aria-label`); keyboard-focusable links/buttons.
- Styling: Tailwind utilities; keep layout simple and readable (no overbuilt dashboard).
