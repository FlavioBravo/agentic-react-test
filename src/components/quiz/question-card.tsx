import type { Question } from '../../types/quiz'

interface QuestionCardProps {
  question: Question
  locked: boolean
  selectedOptionId: string | null
  onSelect: (optionId: string) => void
}

export function QuestionCard({
  question,
  locked,
  selectedOptionId,
  onSelect,
}: QuestionCardProps) {
  const showFeedback = locked && selectedOptionId !== null

  return (
    <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4">
      <h2 className="text-lg font-semibold text-zinc-900">{question.prompt}</h2>

      <ul className="space-y-2">
        {question.options.map((option) => {
          const isSelected = selectedOptionId === option.id
          const isCorrect = option.id === question.correctOptionId
          let styles =
            'border-zinc-300 bg-white hover:border-zinc-500 hover:bg-zinc-50 text-zinc-900'

          if (showFeedback && isCorrect) {
            styles = 'border-emerald-500 bg-emerald-50 text-emerald-950'
          } else if (showFeedback && isSelected && !isCorrect) {
            styles = 'border-red-400 bg-red-50 text-red-950'
          } else if (isSelected && !showFeedback) {
            styles = 'border-zinc-900 bg-zinc-100 text-zinc-900'
          }

          return (
            <li key={option.id}>
              <button
                type="button"
                disabled={locked}
                onClick={() => onSelect(option.id)}
                className={`w-full rounded-lg border px-4 py-3 text-left text-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:cursor-default ${styles}`}
              >
                <span className="font-medium uppercase text-zinc-500">{option.id}. </span>
                {option.text}
              </button>
            </li>
          )
        })}
      </ul>

      {showFeedback ? (
        <div
          className={`rounded-lg px-4 py-3 text-sm ${
            selectedOptionId === question.correctOptionId
              ? 'bg-emerald-50 text-emerald-900'
              : 'bg-red-50 text-red-900'
          }`}
        >
          <p className="font-medium">
            {selectedOptionId === question.correctOptionId ? 'Correct' : 'Incorrect'}
          </p>
          <p className="mt-1">{question.explanation}</p>
        </div>
      ) : null}
    </section>
  )
}
