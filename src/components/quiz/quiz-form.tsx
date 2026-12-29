import { useState, type FormEvent } from 'react'
import type { Category } from '../../types/quiz'
import { ApiError, createQuiz, type CreateQuizInput } from '../../lib/api'

const OPTION_IDS = ['a', 'b', 'c', 'd'] as const

interface QuestionDraft {
  key: string
  prompt: string
  options: [string, string, string, string]
  correctIndex: number | null
  explanation: string
}

interface FieldErrors {
  categoryId?: string
  title?: string
  description?: string
  questions?: string
  questionErrors?: Record<
    string,
    {
      prompt?: string
      options?: string
      correctIndex?: string
      explanation?: string
    }
  >
}

interface QuizFormProps {
  categories: Category[]
  onCreated: (categoryId: string, title: string) => void
}

function createEmptyQuestion(): QuestionDraft {
  return {
    key: crypto.randomUUID(),
    prompt: '',
    options: ['', '', '', ''],
    correctIndex: null,
    explanation: '',
  }
}

function createInitialQuestions(): QuestionDraft[] {
  return Array.from({ length: 5 }, () => createEmptyQuestion())
}

function validateForm(
  categoryId: string,
  title: string,
  description: string,
  questions: QuestionDraft[],
  categoryIds: Set<string>,
): FieldErrors {
  const errors: FieldErrors = { questionErrors: {} }

  if (!categoryId) {
    errors.categoryId = 'Select a category.'
  } else if (!categoryIds.has(categoryId)) {
    errors.categoryId = 'Choose a valid category.'
  }

  const trimmedTitle = title.trim()
  if (!trimmedTitle) {
    errors.title = 'Title is required.'
  } else if (trimmedTitle.length < 3) {
    errors.title = 'Title must be at least 3 characters.'
  }

  if (!description.trim()) {
    errors.description = 'Description is required.'
  }

  if (questions.length < 5) {
    errors.questions = 'Add at least 5 questions.'
  }

  for (const [index, question] of questions.entries()) {
    const questionError: NonNullable<FieldErrors['questionErrors']>[string] = {}

    if (!question.prompt.trim()) {
      questionError.prompt = 'Prompt is required.'
    }

    const emptyOption = question.options.some((option) => !option.trim())
    if (emptyOption) {
      questionError.options = 'All 4 options are required.'
    }

    if (question.correctIndex === null || question.correctIndex < 0 || question.correctIndex > 3) {
      questionError.correctIndex = 'Select the correct option.'
    }

    if (!question.explanation.trim()) {
      questionError.explanation = 'Explanation is required.'
    }

    if (Object.keys(questionError).length > 0) {
      errors.questionErrors![question.key] = questionError
      if (!errors.questions) {
        errors.questions = `Fix errors in question ${index + 1}.`
      }
    }
  }

  if (errors.questionErrors && Object.keys(errors.questionErrors).length === 0) {
    delete errors.questionErrors
  }

  return errors
}

function hasErrors(errors: FieldErrors): boolean {
  return Boolean(
    errors.categoryId ||
      errors.title ||
      errors.description ||
      errors.questions ||
      (errors.questionErrors && Object.keys(errors.questionErrors).length > 0),
  )
}

function toCreatePayload(
  categoryId: string,
  title: string,
  description: string,
  questions: QuestionDraft[],
): CreateQuizInput {
  return {
    categoryId,
    title: title.trim(),
    description: description.trim(),
    questions: questions.map((question) => {
      const options = question.options.map((text, index) => ({
        id: OPTION_IDS[index],
        text: text.trim(),
      }))
      const correctOptionId = OPTION_IDS[question.correctIndex ?? 0]
      return {
        prompt: question.prompt.trim(),
        options,
        correctOptionId,
        explanation: question.explanation.trim(),
      }
    }),
  }
}

export function QuizForm({ categories, onCreated }: QuizFormProps) {
  const [categoryId, setCategoryId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [questions, setQuestions] = useState<QuestionDraft[]>(createInitialQuestions)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const categoryIds = new Set(categories.map((category) => category.id))

  function updateQuestion(key: string, updater: (question: QuestionDraft) => QuestionDraft) {
    setQuestions((current) =>
      current.map((question) => (question.key === key ? updater(question) : question)),
    )
  }

  function addQuestion() {
    setQuestions((current) => [...current, createEmptyQuestion()])
  }

  function removeQuestion(key: string) {
    setQuestions((current) => {
      if (current.length <= 5) {
        return current
      }
      return current.filter((question) => question.key !== key)
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError(null)

    const nextErrors = validateForm(categoryId, title, description, questions, categoryIds)
    setErrors(nextErrors)
    if (hasErrors(nextErrors)) {
      return
    }

    setSubmitting(true)
    try {
      const payload = toCreatePayload(categoryId, title, description, questions)
      const created = await createQuiz(payload)
      onCreated(created.categoryId, created.title)
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Failed to create quiz'
      setSubmitError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8" noValidate>
      <div className="space-y-4">
        <div className="space-y-2">
          <label htmlFor="quiz-category" className="block text-sm font-medium text-zinc-700">
            Category
          </label>
          <select
            id="quiz-category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
            aria-invalid={Boolean(errors.categoryId)}
          >
            <option value="">Select a category…</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {errors.categoryId ? <p className="text-sm text-red-700">{errors.categoryId}</p> : null}
        </div>

        <div className="space-y-2">
          <label htmlFor="quiz-title" className="block text-sm font-medium text-zinc-700">
            Title
          </label>
          <input
            id="quiz-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
            aria-invalid={Boolean(errors.title)}
          />
          {errors.title ? <p className="text-sm text-red-700">{errors.title}</p> : null}
        </div>

        <div className="space-y-2">
          <label htmlFor="quiz-description" className="block text-sm font-medium text-zinc-700">
            Description
          </label>
          <textarea
            id="quiz-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
            aria-invalid={Boolean(errors.description)}
          />
          {errors.description ? <p className="text-sm text-red-700">{errors.description}</p> : null}
        </div>
      </div>

      <fieldset className="space-y-4">
        <legend className="text-lg font-semibold text-zinc-900">Questions</legend>
        {errors.questions ? <p className="text-sm text-red-700">{errors.questions}</p> : null}

        {questions.map((question, index) => {
          const questionError = errors.questionErrors?.[question.key]
          return (
            <div
              key={question.key}
              className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-medium text-zinc-900">Question {index + 1}</h3>
                {questions.length > 5 ? (
                  <button
                    type="button"
                    onClick={() => removeQuestion(question.key)}
                    className="text-sm font-medium text-zinc-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
                  >
                    Remove
                  </button>
                ) : null}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor={`prompt-${question.key}`}
                  className="block text-sm font-medium text-zinc-700"
                >
                  Prompt
                </label>
                <textarea
                  id={`prompt-${question.key}`}
                  value={question.prompt}
                  onChange={(event) =>
                    updateQuestion(question.key, (current) => ({
                      ...current,
                      prompt: event.target.value,
                    }))
                  }
                  rows={2}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
                  aria-invalid={Boolean(questionError?.prompt)}
                />
                {questionError?.prompt ? (
                  <p className="text-sm text-red-700">{questionError.prompt}</p>
                ) : null}
              </div>

              <fieldset className="space-y-3">
                <legend className="text-sm font-medium text-zinc-700">Options</legend>
                {question.options.map((option, optionIndex) => (
                  <div key={OPTION_IDS[optionIndex]} className="flex items-start gap-3">
                    <input
                      type="radio"
                      name={`correct-${question.key}`}
                      id={`correct-${question.key}-${OPTION_IDS[optionIndex]}`}
                      checked={question.correctIndex === optionIndex}
                      onChange={() =>
                        updateQuestion(question.key, (current) => ({
                          ...current,
                          correctIndex: optionIndex,
                        }))
                      }
                      className="mt-2.5"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <label
                        htmlFor={`option-${question.key}-${OPTION_IDS[optionIndex]}`}
                        className="block text-xs font-medium uppercase tracking-wide text-zinc-500"
                      >
                        Option {OPTION_IDS[optionIndex].toUpperCase()}
                        {question.correctIndex === optionIndex ? ' (correct)' : ''}
                      </label>
                      <input
                        id={`option-${question.key}-${OPTION_IDS[optionIndex]}`}
                        type="text"
                        value={option}
                        onChange={(event) =>
                          updateQuestion(question.key, (current) => {
                            const options = [...current.options] as QuestionDraft['options']
                            options[optionIndex] = event.target.value
                            return { ...current, options }
                          })
                        }
                        className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
                      />
                    </div>
                  </div>
                ))}
                {questionError?.options ? (
                  <p className="text-sm text-red-700">{questionError.options}</p>
                ) : null}
                {questionError?.correctIndex ? (
                  <p className="text-sm text-red-700">{questionError.correctIndex}</p>
                ) : null}
              </fieldset>

              <div className="space-y-2">
                <label
                  htmlFor={`explanation-${question.key}`}
                  className="block text-sm font-medium text-zinc-700"
                >
                  Explanation
                </label>
                <textarea
                  id={`explanation-${question.key}`}
                  value={question.explanation}
                  onChange={(event) =>
                    updateQuestion(question.key, (current) => ({
                      ...current,
                      explanation: event.target.value,
                    }))
                  }
                  rows={2}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
                  aria-invalid={Boolean(questionError?.explanation)}
                />
                {questionError?.explanation ? (
                  <p className="text-sm text-red-700">{questionError.explanation}</p>
                ) : null}
              </div>
            </div>
          )
        })}

        <button
          type="button"
          onClick={addQuestion}
          className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
        >
          Add question
        </button>
      </fieldset>

      {submitError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {submitError}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
      >
        {submitting ? 'Creating…' : 'Create quiz'}
      </button>
    </form>
  )
}
