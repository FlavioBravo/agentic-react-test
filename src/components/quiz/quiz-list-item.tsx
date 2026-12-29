import { Link } from 'react-router-dom'
import type { QuizSummary } from '../../types/quiz'

interface QuizListItemProps {
  quiz: QuizSummary
  canStart: boolean
  onBlockedStart: () => void
}

export function QuizListItem({ quiz, canStart, onBlockedStart }: QuizListItemProps) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <p className="font-medium text-zinc-900">{quiz.title}</p>
        <p className="text-sm text-zinc-600">{quiz.description}</p>
        <p className="text-sm text-zinc-500">
          {quiz.questionCount} question{quiz.questionCount === 1 ? '' : 's'}
        </p>
      </div>

      {canStart ? (
        <Link
          to={`/quizzes/${quiz.id}`}
          className="inline-flex w-fit shrink-0 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
        >
          Start
        </Link>
      ) : (
        <button
          type="button"
          onClick={onBlockedStart}
          className="inline-flex w-fit shrink-0 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
        >
          Start
        </button>
      )}
    </li>
  )
}
