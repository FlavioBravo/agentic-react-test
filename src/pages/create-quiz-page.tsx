import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { QuizForm } from '../components/quiz/quiz-form'
import { ApiError, getCategories } from '../lib/api'
import type { Category } from '../types/quiz'

type LoadState = 'idle' | 'loading' | 'success' | 'error'

export default function CreateQuizPage() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState<Category[]>([])
  const [loadState, setLoadState] = useState<LoadState>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoadState('loading')
      setErrorMessage(null)
      try {
        const nextCategories = await getCategories()
        if (cancelled) {
          return
        }
        setCategories(nextCategories)
        setLoadState('success')
      } catch (error) {
        if (cancelled) {
          return
        }
        const message = error instanceof ApiError ? error.message : 'Failed to load categories'
        setErrorMessage(message)
        setLoadState('error')
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [reloadKey])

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

        <header className="space-y-2">
          <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">Create</p>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">Create a quiz</h1>
          <p className="max-w-2xl text-base text-zinc-600">
            No account needed. Quizzes you create are available for every user to take.
          </p>
        </header>

        {loadState === 'loading' || loadState === 'idle' ? (
          <p className="rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-600">
            Loading categories…
          </p>
        ) : null}

        {loadState === 'error' ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <p>{errorMessage}</p>
            <button
              type="button"
              onClick={() => setReloadKey((value) => value + 1)}
              className="mt-2 font-medium underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-800"
            >
              Retry
            </button>
          </div>
        ) : null}

        {loadState === 'success' ? (
          categories.length === 0 ? (
            <p className="rounded-lg border border-dashed border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-600">
              No categories available. Add categories in the mock API data first.
            </p>
          ) : (
            <QuizForm
              categories={categories}
              onCreated={(categoryId, title) => {
                navigate(`/categories/${categoryId}`, {
                  state: { createdQuizTitle: title },
                })
              }}
            />
          )
        ) : null}
      </div>
    </main>
  )
}
