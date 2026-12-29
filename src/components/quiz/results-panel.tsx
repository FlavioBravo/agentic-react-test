import { Link } from 'react-router-dom'
import {
  percentageFromScore,
  performanceMessage,
  scoreFromAnswers,
} from '../../lib/quiz-session'
import type { AttemptAnswer, Question } from '../../types/quiz'

interface ResultsPanelProps {
  questions: Question[]
  answers: AttemptAnswer[]
  categoryId: string
  submitError: string | null
  submittingAttempt: boolean
  onRetrySubmit: () => void
  onRetake: () => void
}

export function ResultsPanel({
  questions,
  answers,
  categoryId,
  submitError,
  submittingAttempt,
  onRetrySubmit,
  onRetake,
}: ResultsPanelProps) {
  const total = questions.length
  const score = scoreFromAnswers(answers)
  const percentage = percentageFromScore(score, total)
  const answerByQuestionId = new Map(answers.map((answer) => [answer.questionId, answer]))
  const missed = questions.filter((question) => {
    const answer = answerByQuestionId.get(question.id)
    return !answer?.isCorrect
  })

  return (
    <section className="space-y-6 rounded-lg border border-zinc-200 bg-white p-5">
      <header className="space-y-2">
        <p className="text-sm font-medium uppercase tracking-wide text-zinc-500">Results</p>
        <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">Quiz complete</h2>
        <p className="text-3xl font-semibold text-zinc-900">
          {score}/{total}{' '}
          <span className="text-xl font-medium text-zinc-600">({percentage}%)</span>
        </p>
        <p className="text-base text-zinc-700">{performanceMessage(percentage)}</p>
      </header>

      {submitError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p>{submitError}</p>
          <button
            type="button"
            onClick={onRetrySubmit}
            disabled={submittingAttempt}
            className="mt-2 font-medium underline-offset-2 hover:underline disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-800"
          >
            {submittingAttempt ? 'Retrying…' : 'Retry saving attempt'}
          </button>
        </div>
      ) : null}

      <div className="space-y-3">
        <h3 className="text-lg font-semibold text-zinc-900">Missed questions</h3>
        {missed.length === 0 ? (
          <p className="text-sm text-zinc-600">You got every question right.</p>
        ) : (
          <ul className="space-y-3">
            {missed.map((question) => {
              const answer = answerByQuestionId.get(question.id)
              const selected = question.options.find(
                (option) => option.id === answer?.selectedOptionId,
              )
              const correct = question.options.find(
                (option) => option.id === question.correctOptionId,
              )
              return (
                <li
                  key={question.id}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm"
                >
                  <p className="font-medium text-zinc-900">{question.prompt}</p>
                  <p className="mt-2 text-red-800">
                    Your answer: {selected?.text ?? '—'}
                  </p>
                  <p className="text-emerald-800">Correct answer: {correct?.text ?? '—'}</p>
                  <p className="mt-2 text-zinc-700">{question.explanation}</p>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onRetake}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
        >
          Retake quiz
        </button>
        <Link
          to={`/categories/${categoryId}`}
          className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
        >
          Back to category
        </Link>
        <Link
          to="/"
          className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
        >
          Home
        </Link>
      </div>
    </section>
  )
}
