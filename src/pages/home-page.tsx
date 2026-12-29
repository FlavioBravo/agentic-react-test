import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSelectedUser } from '../hooks/use-selected-user'
import { ApiError, getAttempts, getCategories, getQuizzes, getUsers } from '../lib/api'
import type { Attempt, Category, QuizSummary, User } from '../types/quiz'

type LoadState = 'idle' | 'loading' | 'success' | 'error'

function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  return date.toLocaleString()
}

export default function HomePage() {
  const { selectedUserId, setSelectedUserId } = useSelectedUser()

  const [users, setUsers] = useState<User[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([])
  const [attempts, setAttempts] = useState<Attempt[]>([])

  const [catalogState, setCatalogState] = useState<LoadState>('idle')
  const [catalogError, setCatalogError] = useState<string | null>(null)
  const [attemptsState, setAttemptsState] = useState<LoadState>('idle')
  const [attemptsError, setAttemptsError] = useState<string | null>(null)
  const [catalogReloadKey, setCatalogReloadKey] = useState(0)
  const [attemptsReloadKey, setAttemptsReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function loadCatalog() {
      setCatalogState('loading')
      setCatalogError(null)
      try {
        const [nextUsers, nextCategories, nextQuizzes] = await Promise.all([
          getUsers(),
          getCategories(),
          getQuizzes(),
        ])
        if (cancelled) {
          return
        }
        setUsers(nextUsers)
        setCategories(nextCategories)
        setQuizzes(nextQuizzes)
        setCatalogState('success')
      } catch (error) {
        if (cancelled) {
          return
        }
        const message = error instanceof ApiError ? error.message : 'Failed to load home data'
        setCatalogError(message)
        setCatalogState('error')
      }
    }

    void loadCatalog()
    return () => {
      cancelled = true
    }
  }, [catalogReloadKey])

  useEffect(() => {
    if (!selectedUserId) {
      return
    }

    let cancelled = false

    async function loadAttempts(userId: string) {
      setAttemptsState('loading')
      setAttemptsError(null)
      try {
        const nextAttempts = await getAttempts(userId)
        if (cancelled) {
          return
        }
        setAttempts(nextAttempts)
        setAttemptsState('success')
      } catch (error) {
        if (cancelled) {
          return
        }
        const message = error instanceof ApiError ? error.message : 'Failed to load attempts'
        setAttemptsError(message)
        setAttemptsState('error')
      }
    }

    void loadAttempts(selectedUserId)
    return () => {
      cancelled = true
    }
  }, [selectedUserId, attemptsReloadKey])

  useEffect(() => {
    if (!selectedUserId || users.length === 0) {
      return
    }
    if (!users.some((user) => user.id === selectedUserId)) {
      setSelectedUserId(null)
    }
  }, [selectedUserId, users, setSelectedUserId])

  const quizTitleById = useMemo(() => {
    const map = new Map<string, string>()
    for (const quiz of quizzes) {
      map.set(quiz.id, quiz.title)
    }
    return map
  }, [quizzes])

  const sortedAttempts = useMemo(() => {
    const filtered = selectedUserId
      ? attempts.filter((attempt) => attempt.userId === selectedUserId)
      : []
    return [...filtered].sort(
      (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime(),
    )
  }, [attempts, selectedUserId])

  const selectedUserName = users.find((user) => user.id === selectedUserId)?.name

  return (
    <main className="min-h-svh bg-zinc-50 text-zinc-800">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-6 py-12">
        <header className="space-y-3">
          <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">
            AI Development Quiz
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
            Test your AI software development skills
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-zinc-600">
            Practice agent design, prompt engineering, and workflow automation with short
            multiple-choice quizzes. Pick a user to track scores over time, browse categories, or
            create a new quiz for everyone.
          </p>
        </header>

        <section className="space-y-3" aria-labelledby="user-select-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="user-select-heading" className="text-lg font-semibold text-zinc-900">
                Select a user
              </h2>
              <p className="text-sm text-zinc-600">
                Required to take quizzes and view attempt history. Not required to create a quiz.
              </p>
            </div>
            {selectedUserId ? (
              <button
                type="button"
                onClick={() => setSelectedUserId(null)}
                className="text-sm font-medium text-zinc-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
              >
                Clear selection
              </button>
            ) : null}
          </div>

          {catalogState === 'loading' || catalogState === 'idle' ? (
            <p className="rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-600">
              Loading users…
            </p>
          ) : null}

          {catalogState === 'error' ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <p>{catalogError}</p>
              <button
                type="button"
                onClick={() => setCatalogReloadKey((value) => value + 1)}
                className="mt-2 font-medium underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-800"
              >
                Retry
              </button>
            </div>
          ) : null}

          {catalogState === 'success' ? (
            <div className="space-y-2">
              <label htmlFor="user-select" className="block text-sm font-medium text-zinc-700">
                Active user
              </label>
              <select
                id="user-select"
                value={selectedUserId ?? ''}
                onChange={(event) => {
                  const value = event.target.value
                  setSelectedUserId(value ? value : null)
                }}
                className="w-full max-w-sm rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
              >
                <option value="">Choose a user…</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name}
                  </option>
                ))}
              </select>
              {selectedUserName ? (
                <p className="text-sm text-zinc-600">
                  Viewing progress for <span className="font-medium text-zinc-900">{selectedUserName}</span>
                </p>
              ) : null}
            </div>
          ) : null}
        </section>

        <section className="space-y-3" aria-labelledby="create-quiz-heading">
          <h2 id="create-quiz-heading" className="text-lg font-semibold text-zinc-900">
            Create a quiz
          </h2>
          <p className="text-sm text-zinc-600">
            Anyone can add a quiz. New quizzes become available to all users.
          </p>
          <Link
            to="/quizzes/create"
            className={`inline-flex w-fit rounded-lg px-4 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 ${
              selectedUserId
                ? 'bg-zinc-900 text-white hover:bg-zinc-700'
                : 'border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100'
            }`}
          >
            Create quiz
          </Link>
        </section>

        {selectedUserId ? (
          <section className="space-y-3" aria-labelledby="attempt-history-heading">
            <h2 id="attempt-history-heading" className="text-lg font-semibold text-zinc-900">
              Attempt history
            </h2>

            {attemptsState === 'loading' || attemptsState === 'idle' ? (
              <p className="rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-600">
                Loading attempts…
              </p>
            ) : null}

            {attemptsState === 'error' ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                <p>{attemptsError}</p>
                <button
                  type="button"
                  onClick={() => setAttemptsReloadKey((value) => value + 1)}
                  className="mt-2 font-medium underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-800"
                >
                  Retry
                </button>
              </div>
            ) : null}

            {attemptsState === 'success' && sortedAttempts.length === 0 ? (
              <p className="rounded-lg border border-dashed border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-600">
                No attempts yet. Browse a category and start a quiz to build your history.
              </p>
            ) : null}

            {attemptsState === 'success' && sortedAttempts.length > 0 ? (
              <ul className="divide-y divide-zinc-200 overflow-hidden rounded-lg border border-zinc-200 bg-white">
                {sortedAttempts.map((attempt) => (
                  <li key={attempt.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium text-zinc-900">
                        {quizTitleById.get(attempt.quizId) ?? attempt.quizId}
                      </p>
                      <p className="text-sm text-zinc-500">{formatDate(attempt.completedAt)}</p>
                    </div>
                    <p className="text-sm font-medium text-zinc-800">
                      {attempt.score}/{attempt.total} ({attempt.percentage}%)
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}

        <section className="space-y-3" aria-labelledby="categories-heading">
          <h2 id="categories-heading" className="text-lg font-semibold text-zinc-900">
            Quizzes by category
          </h2>
          <p className="text-sm text-zinc-600">
            Browse categories anytime. Starting a quiz later will require a selected user.
          </p>

          {catalogState === 'loading' || catalogState === 'idle' ? (
            <p className="rounded-lg border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-600">
              Loading categories…
            </p>
          ) : null}

          {catalogState === 'success' && categories.length === 0 ? (
            <p className="rounded-lg border border-dashed border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-600">
              No categories available yet.
            </p>
          ) : null}

          {catalogState === 'success' && categories.length > 0 ? (
            <ul className="grid gap-3">
              {categories.map((category) => (
                <li key={category.id}>
                  <Link
                    to={`/categories/${category.id}`}
                    className="block rounded-lg border border-zinc-200 bg-white px-4 py-3 transition hover:border-zinc-400 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
                  >
                    <p className="font-medium text-zinc-900">{category.name}</p>
                    <p className="mt-1 text-sm text-zinc-600">{category.description}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      </div>
    </main>
  )
}
