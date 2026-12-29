import type { AttemptAnswer, Question, Quiz } from '../types/quiz'

export const QUIZ_PROGRESS_VERSION = 1 as const

export type QuizPhase = 'in_progress' | 'results'

export interface QuizSessionState {
  phase: QuizPhase
  currentIndex: number
  answers: AttemptAnswer[]
  locked: boolean
  attemptSubmitted: boolean
}

export interface PersistedQuizProgress {
  version: typeof QUIZ_PROGRESS_VERSION
  quizId: string
  userId: string
  phase: QuizPhase
  currentIndex: number
  answers: AttemptAnswer[]
  locked: boolean
  attemptSubmitted: boolean
}

export type QuizSessionAction =
  | { type: 'hydrate'; state: QuizSessionState }
  | { type: 'reset' }
  | { type: 'select_option'; question: Question; selectedOptionId: string }
  | { type: 'next'; totalQuestions: number }
  | { type: 'mark_attempt_submitted' }
  | { type: 'mark_attempt_failed' }

export function createInitialSessionState(): QuizSessionState {
  return {
    phase: 'in_progress',
    currentIndex: 0,
    answers: [],
    locked: false,
    attemptSubmitted: false,
  }
}

export function quizSessionReducer(
  state: QuizSessionState,
  action: QuizSessionAction,
): QuizSessionState {
  switch (action.type) {
    case 'hydrate':
      return action.state
    case 'reset':
      return createInitialSessionState()
    case 'select_option': {
      if (state.phase !== 'in_progress' || state.locked) {
        return state
      }
      const isCorrect = action.selectedOptionId === action.question.correctOptionId
      const nextAnswer: AttemptAnswer = {
        questionId: action.question.id,
        selectedOptionId: action.selectedOptionId,
        isCorrect,
      }
      const withoutCurrent = state.answers.filter(
        (answer) => answer.questionId !== action.question.id,
      )
      return {
        ...state,
        locked: true,
        answers: [...withoutCurrent, nextAnswer],
      }
    }
    case 'next': {
      if (state.phase !== 'in_progress' || !state.locked) {
        return state
      }
      const isLast = state.currentIndex >= action.totalQuestions - 1
      if (isLast) {
        return {
          ...state,
          phase: 'results',
          locked: false,
        }
      }
      return {
        ...state,
        currentIndex: state.currentIndex + 1,
        locked: false,
      }
    }
    case 'mark_attempt_submitted':
      return { ...state, attemptSubmitted: true }
    case 'mark_attempt_failed':
      return { ...state, attemptSubmitted: false }
    default:
      return state
  }
}

export function progressStorageKey(userId: string, quizId: string): string {
  return `quiz-progress:v${QUIZ_PROGRESS_VERSION}:${userId}:${quizId}`
}

export function scoreFromAnswers(answers: AttemptAnswer[]): number {
  return answers.reduce((total, answer) => total + (answer.isCorrect ? 1 : 0), 0)
}

export function percentageFromScore(score: number, total: number): number {
  if (total <= 0) {
    return 0
  }
  return Math.round((score / total) * 100)
}

export function performanceMessage(percentage: number): string {
  if (percentage < 50) {
    return 'Needs practice — review the explanations and try again.'
  }
  if (percentage < 80) {
    return 'Solid work — a bit more practice will get you there.'
  }
  return 'Excellent — you know this material well.'
}

function isAttemptAnswer(value: unknown): value is AttemptAnswer {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const record = value as Record<string, unknown>
  return (
    typeof record.questionId === 'string' &&
    typeof record.selectedOptionId === 'string' &&
    typeof record.isCorrect === 'boolean'
  )
}

export function readPersistedProgress(
  userId: string,
  quizId: string,
): PersistedQuizProgress | null {
  try {
    const raw = localStorage.getItem(progressStorageKey(userId, quizId))
    if (!raw) {
      return null
    }
    const parsed = JSON.parse(raw) as unknown
    if (typeof parsed !== 'object' || parsed === null) {
      return null
    }
    const record = parsed as Record<string, unknown>
    if (record.version !== QUIZ_PROGRESS_VERSION) {
      return null
    }
    if (record.quizId !== quizId || record.userId !== userId) {
      return null
    }
    if (record.phase !== 'in_progress' && record.phase !== 'results') {
      return null
    }
    if (typeof record.currentIndex !== 'number' || record.currentIndex < 0) {
      return null
    }
    if (typeof record.locked !== 'boolean' || typeof record.attemptSubmitted !== 'boolean') {
      return null
    }
    if (!Array.isArray(record.answers) || !record.answers.every(isAttemptAnswer)) {
      return null
    }
    return {
      version: QUIZ_PROGRESS_VERSION,
      quizId,
      userId,
      phase: record.phase,
      currentIndex: record.currentIndex,
      answers: record.answers,
      locked: record.locked,
      attemptSubmitted: record.attemptSubmitted,
    }
  } catch {
    return null
  }
}

export function writePersistedProgress(
  userId: string,
  quizId: string,
  state: QuizSessionState,
): void {
  const payload: PersistedQuizProgress = {
    version: QUIZ_PROGRESS_VERSION,
    quizId,
    userId,
    phase: state.phase,
    currentIndex: state.currentIndex,
    answers: state.answers,
    locked: state.locked,
    attemptSubmitted: state.attemptSubmitted,
  }
  try {
    localStorage.setItem(progressStorageKey(userId, quizId), JSON.stringify(payload))
  } catch {
    // Ignore storage failures
  }
}

export function clearPersistedProgress(userId: string, quizId: string): void {
  try {
    localStorage.removeItem(progressStorageKey(userId, quizId))
  } catch {
    // Ignore storage failures
  }
}

export function restoreSessionFromProgress(
  quiz: Quiz,
  progress: PersistedQuizProgress,
): QuizSessionState | null {
  const questionIds = new Set(quiz.questions.map((question) => question.id))
  if (progress.answers.some((answer) => !questionIds.has(answer.questionId))) {
    return null
  }
  if (progress.currentIndex >= quiz.questions.length) {
    return null
  }
  if (progress.phase === 'in_progress') {
    const currentQuestion = quiz.questions[progress.currentIndex]
    const hasAnswerForCurrent = progress.answers.some(
      (answer) => answer.questionId === currentQuestion.id,
    )
    if (progress.locked !== hasAnswerForCurrent) {
      return null
    }
  }
  if (progress.phase === 'results' && progress.answers.length !== quiz.questions.length) {
    return null
  }
  return {
    phase: progress.phase,
    currentIndex: progress.currentIndex,
    answers: progress.answers,
    locked: progress.locked,
    attemptSubmitted: progress.attemptSubmitted,
  }
}
