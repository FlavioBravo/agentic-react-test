import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { QuizListItem } from '../components/quiz/quiz-list-item'
import { useSelectedUser } from '../hooks/use-selected-user'
import { ApiError, getCategory, getQuizzes } from '../lib/api'
import type { Category, QuizSummary } from '../types/quiz'

type LoadState = 'idle' | 'loading' | 'success' | 'error'

interface CategoryLocationState {
  createdQuizTitle?: string
}

export default function CategoryQuizzesPage() {
  const { categoryId } = useParams<{ categoryId: string }>()
  const location = useLocation()
  const { selectedUserId } = useSelectedUser()

  const [category, setCategory] = useState<Category | null>(null)
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([])
  const [loadState, setLoadState] = useState<LoadState>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isNotFound, setIsNotFound] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [startFeedback, setStartFeedback] = useState<string | null>(null)
  const [createdQuizTitle] = useState<string | null>(() => {
    const state = location.state as CategoryLocationState | null
    return state?.createdQuizTitle ?? null
  })

  useEffect(() => {
    const state = location.state as CategoryLocationState | null
    if (state?.createdQuizTitle) {
      window.history.replaceState({}, document.title)
    }
  }, [location.state])

  useEffect(() => {
    if (!categoryId) {
      return
    }

    let cancelled = false

    async function load(id: string) {
      setLoadState('loading')
      setErrorMessage(null)
      setIsNotFound(false)
      setStartFeedback(null)

      try {
        const [nextCategory, nextQuizzes] = await Promise.all([
          getCategory(id),
          getQuizzes(id),
        ])
        if (cancelled) {
          return
        }
        setCategory(nextCategory)
        setQuizzes(nextQuizzes)
        setLoadState('success')
      } catch (error) {
        if (cancelled) {
          return
        }
        const apiError = error instanceof ApiError ? error : null
        setCategory(null)
        setQuizzes([])
        setIsNotFound(apiError?.status === 404)
        setErrorMessage(apiError?.message ?? 'Failed to load category quizzes')
        setLoadState('error')
      }
    }

    void load(categoryId)
    return () => {
      cancelled = true
    }
  }, [categoryId, reloadKey])

  function handleBlockedStart() {
    setStartFeedback('Select a user on the home page before starting a quiz.')
  }

  if (!categoryId) {
    return (
      <main className="min-h-svh bg-zinc-50 text-zinc-800">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 py-12">
          <Link
            to="/"
            className="text-sm font-medium text-zinc-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            ← Back to home
          </Link>
          <section className="space-y-3 rounded-lg border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800">
            <h1 className="text-lg font-semibold text-red-900">Category not found</h1>
            <p>Category id is missing from the URL.</p>
            <Link
              to="/"
              className="font-medium underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-800"
            >
              Go home
            </Link>
          </section>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-svh bg-zinc-50 text-zinc-800">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 py-12">
        <div>
          <Link
            to="/"
            className="text-sm font-medium text-zinc-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            ← Back to home
          </Link>
        </div>

        {loadState === 'loading' || loadState === 'idle' ? (
          <p className="rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-600">
            Loading category…
          </p>
        ) : null}

        {loadState === 'error' ? (
          <section className="space-y-3 rounded-lg border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800">
            <h1 className="text-lg font-semibold text-red-900">
              {isNotFound ? 'Category not found' : 'Something went wrong'}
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

        {loadState === 'success' && category ? (
          <>
            <header className="space-y-2">
              <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">
                Category
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
                {category.name}
              </h1>
              <p className="max-w-2xl text-base text-zinc-600">{category.description}</p>
              {!selectedUserId ? (
                <p className="text-sm text-zinc-600">
                  Browse freely. To start a quiz,{' '}
                  <Link
                    to="/"
                    className="font-medium text-zinc-900 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
                  >
                    select a user on home
                  </Link>
                  .
                </p>
              ) : null}
            </header>

            {createdQuizTitle ? (
              <div
                role="status"
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
              >
                Quiz “{createdQuizTitle}” was created and is available below.
              </div>
            ) : null}

            {startFeedback ? (
              <div
                role="status"
                className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
              >
                <p>{startFeedback}</p>
                <Link
                  to="/"
                  className="mt-2 inline-block font-medium underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-900"
                >
                  Go select a user
                </Link>
              </div>
            ) : null}

            <section className="space-y-3" aria-labelledby="quizzes-heading">
              <h2 id="quizzes-heading" className="text-lg font-semibold text-zinc-900">
                Quizzes
              </h2>

              {quizzes.length === 0 ? (
                <p className="rounded-lg border border-dashed border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-600">
                  No quizzes in this category yet.
                </p>
              ) : (
                <ul className="grid gap-3">
                  {quizzes.map((quiz) => (
                    <QuizListItem
                      key={quiz.id}
                      quiz={quiz}
                      canStart={Boolean(selectedUserId)}
                      onBlockedStart={handleBlockedStart}
                    />
                  ))}
                </ul>
              )}
            </section>
          </>
        ) : null}
      </div>
    </main>
  )
}
