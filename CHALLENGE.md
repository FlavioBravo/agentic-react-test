### The Coding Challenge

The AI Development Quiz App is an educational product designed to help users test and reinforce their understanding of AI software development concepts, including agent design, prompt engineering, and workflow automation. The goal is to build a small but realistic quiz platform that feels like a complete product — something that could be extended, improved, or scaled in future iterations.

We describe *what* the product must do and the constraints that matter. **The component structure, state approach, data shape, and implementation choices are yours to design and justify** — there is no single expected solution.

### Quiz Platform

- Help users learn and test their knowledge of AI software development concepts
- Provide a smooth and engaging quiz-taking experience
- Record user progress and results over time
- Support easy expansion with new quizzes or question sets
- Demonstrate best practices in product structure, persistence, and user flow

### What the app must let users do

- **Browse and start** — a clear landing view explaining the app, a list of quiz categories, and the ability to select and start a quiz.
- **Take a quiz** — answer multiple-choice questions (at least 5 per quiz), see correct/incorrect answers with explanations after each answer, stay oriented with a progress indicator, and retake a quiz.
- **See results** — a total score and percentage, a performance message that varies with the score, and the ability to review which questions were missed.
- **Track progress** — past scores and attempt history that persist across sessions, and a simple view of progress over time.

*Optional / stretch:* username or profile, leaderboard, daily/weekly challenge, randomized question order, or a "Learn Mode" that shows explanations before answering.

### Constraints that matter

These are the decisions we most want you to handle well. An agent's happy-path UI typically gets them wrong, so verify them by actually interacting with your app:

1. **Stays correct under real interaction.** Rapidly clicking an answer or "Next" must not double-count the score or skip a question; the UI must handle its own state and any async data loading without breaking.
2. **Survives interruption.** Refreshing mid-quiz or returning later must not corrupt saved progress — persisted state should be handled deliberately, not assumed.
3. **Handles empty/loading/error states.** The app should not render broken or blank views while data is loading or if something fails.

### Data

Use a mock API to fetch quiz data (it can be as simple as a local object or JSON file). **You design the data shape** — you may use any sample questions you like.

**Illustrative flow (for orientation — not a required sequence):**

A user opens the app, sees the available quiz categories, and starts "Agent Fundamentals." They answer each multiple-choice question and immediately see whether they were right, with an explanation. After the final question, they get a score — say 4/5 (80%) — with a performance message, can review the questions they missed, and can retake the quiz. Their result is saved so it's still there when they return.

---

## Acceptance Criteria

- The capabilities above are implemented and functional
- Quiz state (progress, scoring, persistence) is managed correctly and survives a refresh
- Rapid or repeated clicks do not corrupt the score or skip questions
- Loading, empty, and error states are handled (no broken/blank views)
- Uses a mock API to fetch quiz data
- Users can start, finish, and retake quizzes
- Form validation and user feedback are present
- Basic, consistent styling (CSS or framework)
- Submit a zip file of your project (including the `.chat-history` interaction log):
    - Remove unnecessary folders (e.g. `node_modules`, `vendor`, `venv`, `.gradle`, `build`)