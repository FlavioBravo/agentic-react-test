import { useEffect, useReducer, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ProgressBar } from '../components/quiz/progress-bar'
import { QuestionCard } from '../components/quiz/question-card'
import { ResultsPanel } from '../components/quiz/results-panel'
import { useSelectedUser } from '../hooks/use-selected-user'
import { ApiError, createAttempt, getQuiz } from '../lib/api'
import {
  clearPersistedProgress,
  createInitialSessionState,
  percentageFromScore,
  quizSessionReducer,
  readPersistedProgress,
  restoreSessionFromProgress,
  scoreFromAnswers,
  writePersistedProgress,
  type QuizSessionState,
} from '../lib/quiz-session'
import type { AttemptAnswer, Quiz } from '../types/quiz'

type LoadState = 'idle' | 'loading' | 'success' | 'error'

const inFlightAttemptKeys = new Set<string>()

function buildAttemptKey(userId: string, quizId: string, answers: AttemptAnswer[]): string {
  const signature = answers
    .map((answer) => `${answer.questionId}:${answer.selectedOptionId}`)
    .join('|')
  return `${userId}:${quizId}:${signature}`
}

export default function TakeQuizPage() {
  const { quizId } = useParams<{ quizId: string }>()
  const { selectedUserId } = useSelectedUser()

  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [loadState, setLoadState] = useState<LoadState>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isNotFound, setIsNotFound] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const [session, dispatch] = useReducer(quizSessionReducer, undefined, createInitialSessionState)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submittingAttempt, setSubmittingAttempt] = useState(false)

  async function persistAttempt(
    activeQuiz: Quiz,
    userId: string,
    activeSession: QuizSessionState,
  ): Promise<void> {
    if (activeSession.phase !== 'results' || activeSession.attemptSubmitted) {
      return
    }

    const key = buildAttemptKey(userId, activeQuiz.id, activeSession.answers)
    if (inFlightAttemptKeys.has(key)) {
      return
    }
    inFlightAttemptKeys.add(key)

    setSubmittingAttempt(true)
    setSubmitError(null)

    const score = scoreFromAnswers(activeSession.answers)
    const total = activeQuiz.questions.length
    const percentage = percentageFromScore(score, total)

    try {
      await createAttempt({
        userId,
        quizId: activeQuiz.id,
        score,
        total,
        percentage,
        answers: activeSession.answers,
        completedAt: new Date().toISOString(),
      })
      dispatch({ type: 'mark_attempt_submitted' })
      clearPersistedProgress(userId, activeQuiz.id)
    } catch (error) {
      inFlightAttemptKeys.delete(key)
      const message = error instanceof ApiError ? error.message : 'Failed to save attempt'
      setSubmitError(message)
      dispatch({ type: 'mark_attempt_failed' })
    } finally {
      setSubmittingAttempt(false)
    }
  }

  useEffect(() => {
    if (!quizId) {
      return
    }

    let cancelled = false

    async function load(id: string) {
      setLoadState('loading')
      setErrorMessage(null)
      setIsNotFound(false)
      setSubmitError(null)
      dispatch({ type: 'reset' })

      try {
        const nextQuiz = await getQuiz(id)
        if (cancelled) {
          return
        }

        let nextSession: QuizSessionState = createInitialSessionState()
        if (selectedUserId) {
          const progress = readPersistedProgress(selectedUserId, nextQuiz.id)
          if (progress) {
            const restored = restoreSessionFromProgress(nextQuiz, progress)
            if (restored) {
              nextSession = restored
            } else {
              clearPersistedProgress(selectedUserId, nextQuiz.id)
            }
          }
        }

        setQuiz(nextQuiz)
        dispatch({ type: 'hydrate', state: nextSession })
        setLoadState('success')

        if (
          selectedUserId &&
          nextSession.phase === 'results' &&
          !nextSession.attemptSubmitted
        ) {
          void persistAttempt(nextQuiz, selectedUserId, nextSession)
        }
      } catch (error) {
        if (cancelled) {
          return
        }
        const apiError = error instanceof ApiError ? error : null
        setQuiz(null)
        setIsNotFound(apiError?.status === 404)
        setErrorMessage(apiError?.message ?? 'Failed to load quiz')
        setLoadState('error')
      }
    }

    void load(quizId)
    return () => {
      cancelled = true
    }
  }, [quizId, reloadKey, selectedUserId])

  useEffect(() => {
    if (!selectedUserId || !quiz || loadState !== 'success') {
      return
    }
    if (session.phase === 'results' && session.attemptSubmitted) {
      clearPersistedProgress(selectedUserId, quiz.id)
      return
    }
    writePersistedProgress(selectedUserId, quiz.id, session)
  }, [selectedUserId, quiz, session, loadState])

  function handleSelect(optionId: string) {
    if (!quiz || session.phase !== 'in_progress') {
      return
    }
    const question = quiz.questions[session.currentIndex]
    dispatch({ type: 'select_option', question, selectedOptionId: optionId })
  }

  function handleNext() {
    if (!quiz || !selectedUserId || session.phase !== 'in_progress' || !session.locked) {
      return
    }

    const isLast = session.currentIndex >= quiz.questions.length - 1
    dispatch({ type: 'next', totalQuestions: quiz.questions.length })

    if (isLast) {
      const resultsSession: QuizSessionState = {
        ...session,
        phase: 'results',
        locked: false,
      }
      void persistAttempt(quiz, selectedUserId, resultsSession)
    }
  }

  function handleRetake() {
    if (selectedUserId && quiz) {
      clearPersistedProgress(selectedUserId, quiz.id)
      for (const key of inFlightAttemptKeys) {
        if (key.startsWith(`${selectedUserId}:${quiz.id}:`)) {
          inFlightAttemptKeys.delete(key)
        }
      }
    }
    setSubmitError(null)
    dispatch({ type: 'reset' })
  }

  if (!quizId) {
    return (
      <main className="min-h-svh bg-zinc-50 text-zinc-800">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-12">
          <Link
            to="/"
            className="text-sm font-medium text-zinc-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            ← Back to home
          </Link>
          <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            Quiz id is missing from the URL.
          </p>
        </div>
      </main>
    )
  }

  if (!selectedUserId) {
    return (
      <main className="min-h-svh bg-zinc-50 text-zinc-800">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-12">
          <Link
            to="/"
            className="text-sm font-medium text-zinc-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            ← Back to home
          </Link>
          <section className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-950">
            <h1 className="text-lg font-semibold">Select a user to take this quiz</h1>
            <p>
              Choose a user on the home page before answering questions so your score can be saved.
            </p>
            <Link
              to="/"
              className="inline-flex rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
            >
              Go select a user
            </Link>
          </section>
        </div>
      </main>
    )
  }

  const currentQuestion = quiz?.questions[session.currentIndex]
  const selectedForCurrent =
    currentQuestion &&
    session.answers.find((answer) => answer.questionId === currentQuestion.id)?.selectedOptionId

  return (
    <main className="min-h-svh bg-zinc-50 text-zinc-800">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 py-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={quiz ? `/categories/${quiz.categoryId}` : '/'}
            className="text-sm font-medium text-zinc-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            ← Back
          </Link>
        </div>

        {loadState === 'loading' || loadState === 'idle' ? (
          <p className="rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-600">
            Loading quiz…
          </p>
        ) : null}

        {loadState === 'error' ? (
          <section className="space-y-3 rounded-lg border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800">
            <h1 className="text-lg font-semibold text-red-900">
              {isNotFound ? 'Quiz not found' : 'Something went wrong'}
            </h1>
            <p>{errorMessage}</p>
            <div className="flex flex-wrap gap-3">
              {!isNotFound ? (
                <button
                  type="button"
                  onClick={() => setReloadKey((value) => value + 1)}
                  className="font-medium underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-800"
                >
                  Retry
                </button>
              ) : null}
              <Link
                to="/"
                className="font-medium underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-800"
              >
                Go home
              </Link>
            </div>
          </section>
        ) : null}

        {loadState === 'success' && quiz ? (
          <>
            <header className="space-y-2">
              <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">Take quiz</p>
              <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">{quiz.title}</h1>
              <p className="text-base text-zinc-600">{quiz.description}</p>
            </header>

            {session.phase === 'in_progress' && currentQuestion ? (
              <div className="space-y-4">
                <ProgressBar
                  current={session.currentIndex + 1}
                  total={quiz.questions.length}
                />
                <QuestionCard
                  question={currentQuestion}
                  locked={session.locked}
                  selectedOptionId={selectedForCurrent ?? null}
                  onSelect={handleSelect}
                />
                {session.locked ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
                  >
                    {session.currentIndex >= quiz.questions.length - 1
                      ? 'See results'
                      : 'Next question'}
                  </button>
                ) : null}
              </div>
            ) : null}

            {session.phase === 'results' ? (
              <ResultsPanel
                questions={quiz.questions}
                answers={session.answers}
                categoryId={quiz.categoryId}
                submitError={submitError}
                submittingAttempt={submittingAttempt}
                onRetrySubmit={() => {
                  if (selectedUserId) {
                    void persistAttempt(quiz, selectedUserId, session)
                  }
                }}
                onRetake={handleRetake}
              />
            ) : null}
          </>
        ) : null}
      </div>
    </main>
  )
}
