import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { randomUUID } from 'node:crypto'
import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type {
  Attempt,
  AttemptAnswer,
  Database,
  Question,
  Quiz,
  QuizOption,
  QuizSummary,
} from './types.ts'

const __dirname = dirname(fileURLToPath(import.meta.url))
const DB_PATH = join(__dirname, 'data', 'db.json')
const PORT = Number(process.env.PORT) || 3001

let db: Database = loadDb()

function loadDb(): Database {
  const raw = readFileSync(DB_PATH, 'utf8')
  return JSON.parse(raw) as Database
}

function saveDb(): void {
  const tmpPath = `${DB_PATH}.${process.pid}.tmp`
  writeFileSync(tmpPath, `${JSON.stringify(db, null, 2)}\n`, 'utf8')
  renameSync(tmpPath, DB_PATH)
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
  })
  res.end(payload)
}

function setCors(res: ServerResponse): void {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  }
  if (chunks.length === 0) {
    return null
  }
  const text = Buffer.concat(chunks).toString('utf8')
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new Error('INVALID_JSON')
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function toQuizSummary(quiz: Quiz): QuizSummary {
  return {
    id: quiz.id,
    categoryId: quiz.categoryId,
    title: quiz.title,
    description: quiz.description,
    questionCount: quiz.questions.length,
  }
}

function normalizeOptions(raw: unknown, questionIndex: number): { options?: QuizOption[]; error?: string } {
  if (!Array.isArray(raw) || raw.length !== 4) {
    return { error: `questions[${questionIndex}].options must contain exactly 4 options` }
  }

  const options: QuizOption[] = []
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i]
    if (!isRecord(item)) {
      return { error: `questions[${questionIndex}].options[${i}] must be an object` }
    }
    const text = asString(item.text)?.trim()
    if (!text) {
      return { error: `questions[${questionIndex}].options[${i}].text is required` }
    }
    const id = asString(item.id)?.trim() || String.fromCharCode(97 + i)
    options.push({ id, text })
  }

  const ids = new Set(options.map((option) => option.id))
  if (ids.size !== options.length) {
    return { error: `questions[${questionIndex}].options must have unique ids` }
  }

  return { options }
}

function normalizeQuestions(raw: unknown): { questions?: Question[]; error?: string } {
  if (!Array.isArray(raw) || raw.length < 5) {
    return { error: 'questions must be an array with at least 5 items' }
  }

  const questions: Question[] = []
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i]
    if (!isRecord(item)) {
      return { error: `questions[${i}] must be an object` }
    }

    const prompt = asString(item.prompt)?.trim()
    const explanation = asString(item.explanation)?.trim()
    if (!prompt) {
      return { error: `questions[${i}].prompt is required` }
    }
    if (!explanation) {
      return { error: `questions[${i}].explanation is required` }
    }

    const optionsResult = normalizeOptions(item.options, i)
    if (optionsResult.error || !optionsResult.options) {
      return { error: optionsResult.error ?? `questions[${i}].options is invalid` }
    }

    const correctOptionId = asString(item.correctOptionId)?.trim()
    if (!correctOptionId) {
      return { error: `questions[${i}].correctOptionId is required` }
    }
    if (!optionsResult.options.some((option) => option.id === correctOptionId)) {
      return { error: `questions[${i}].correctOptionId must match an option id` }
    }

    questions.push({
      id: asString(item.id)?.trim() || `q-${randomUUID()}`,
      prompt,
      options: optionsResult.options,
      correctOptionId,
      explanation,
    })
  }

  return { questions }
}

function createQuizFromBody(body: unknown): { quiz?: Quiz; error?: string; status?: number } {
  if (!isRecord(body)) {
    return { error: 'Body must be a JSON object', status: 400 }
  }

  const categoryId = asString(body.categoryId)?.trim()
  const title = asString(body.title)?.trim()
  const description = asString(body.description)?.trim()

  if (!categoryId) {
    return { error: 'categoryId is required', status: 400 }
  }
  if (!db.categories.some((category) => category.id === categoryId)) {
    return { error: `Category not found: ${categoryId}`, status: 404 }
  }
  if (!title || title.length < 3) {
    return { error: 'title is required (min length 3)', status: 400 }
  }
  if (!description) {
    return { error: 'description is required', status: 400 }
  }

  const questionsResult = normalizeQuestions(body.questions)
  if (questionsResult.error || !questionsResult.questions) {
    return { error: questionsResult.error ?? 'questions are invalid', status: 400 }
  }

  return {
    quiz: {
      id: asString(body.id)?.trim() || `quiz-${randomUUID()}`,
      categoryId,
      title,
      description,
      questions: questionsResult.questions,
    },
  }
}

function createAttemptFromBody(body: unknown): { attempt?: Attempt; error?: string; status?: number } {
  if (!isRecord(body)) {
    return { error: 'Body must be a JSON object', status: 400 }
  }

  const userId = asString(body.userId)?.trim()
  const quizId = asString(body.quizId)?.trim()
  const score = asNumber(body.score)
  const total = asNumber(body.total)
  const percentage = asNumber(body.percentage)
  const completedAt = asString(body.completedAt)?.trim() || new Date().toISOString()

  if (!userId) {
    return { error: 'userId is required', status: 400 }
  }
  if (!quizId) {
    return { error: 'quizId is required', status: 400 }
  }
  if (!db.users.some((user) => user.id === userId)) {
    return { error: `User not found: ${userId}`, status: 404 }
  }
  if (!db.quizzes.some((quiz) => quiz.id === quizId)) {
    return { error: `Quiz not found: ${quizId}`, status: 404 }
  }
  if (score === null || score < 0) {
    return { error: 'score must be a non-negative number', status: 400 }
  }
  if (total === null || total <= 0) {
    return { error: 'total must be a positive number', status: 400 }
  }
  if (percentage === null || percentage < 0 || percentage > 100) {
    return { error: 'percentage must be a number between 0 and 100', status: 400 }
  }
  if (!Array.isArray(body.answers) || body.answers.length === 0) {
    return { error: 'answers must be a non-empty array', status: 400 }
  }

  const answers: AttemptAnswer[] = []
  for (let i = 0; i < body.answers.length; i += 1) {
    const item = body.answers[i]
    if (!isRecord(item)) {
      return { error: `answers[${i}] must be an object`, status: 400 }
    }
    const questionId = asString(item.questionId)?.trim()
    const selectedOptionId = asString(item.selectedOptionId)?.trim()
    if (!questionId) {
      return { error: `answers[${i}].questionId is required`, status: 400 }
    }
    if (!selectedOptionId) {
      return { error: `answers[${i}].selectedOptionId is required`, status: 400 }
    }
    if (typeof item.isCorrect !== 'boolean') {
      return { error: `answers[${i}].isCorrect must be a boolean`, status: 400 }
    }
    answers.push({ questionId, selectedOptionId, isCorrect: item.isCorrect })
  }

  return {
    attempt: {
      id: asString(body.id)?.trim() || `attempt-${randomUUID()}`,
      userId,
      quizId,
      score,
      total,
      percentage,
      answers,
      completedAt,
    },
  }
}

async function handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  setCors(res)

  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  const host = req.headers.host ?? `localhost:${PORT}`
  const url = new URL(req.url ?? '/', `http://${host}`)
  const { pathname, searchParams } = url
  const method = req.method ?? 'GET'

  try {
    if (method === 'GET' && pathname === '/api/users') {
      sendJson(res, 200, db.users)
      return
    }

    if (method === 'GET' && pathname === '/api/categories') {
      sendJson(res, 200, db.categories)
      return
    }

    const categoryMatch = pathname.match(/^\/api\/categories\/([^/]+)$/)
    if (method === 'GET' && categoryMatch) {
      const category = db.categories.find((item) => item.id === categoryMatch[1])
      if (!category) {
        sendJson(res, 404, { error: `Category not found: ${categoryMatch[1]}` })
        return
      }
      sendJson(res, 200, category)
      return
    }

    if (method === 'GET' && pathname === '/api/quizzes') {
      const categoryId = searchParams.get('categoryId')
      const quizzes = categoryId
        ? db.quizzes.filter((quiz) => quiz.categoryId === categoryId)
        : db.quizzes
      sendJson(res, 200, quizzes.map(toQuizSummary))
      return
    }

    const quizMatch = pathname.match(/^\/api\/quizzes\/([^/]+)$/)
    if (method === 'GET' && quizMatch) {
      const quiz = db.quizzes.find((item) => item.id === quizMatch[1])
      if (!quiz) {
        sendJson(res, 404, { error: `Quiz not found: ${quizMatch[1]}` })
        return
      }
      sendJson(res, 200, quiz)
      return
    }

    if (method === 'POST' && pathname === '/api/quizzes') {
      let body: unknown
      try {
        body = await readBody(req)
      } catch {
        sendJson(res, 400, { error: 'Invalid JSON body' })
        return
      }
      const result = createQuizFromBody(body)
      if (!result.quiz) {
        sendJson(res, result.status ?? 400, { error: result.error ?? 'Invalid quiz' })
        return
      }
      db.quizzes.push(result.quiz)
      saveDb()
      sendJson(res, 201, result.quiz)
      return
    }

    if (method === 'GET' && pathname === '/api/attempts') {
      const userId = searchParams.get('userId')
      const attempts = userId
        ? db.attempts.filter((attempt) => attempt.userId === userId)
        : db.attempts
      sendJson(res, 200, attempts)
      return
    }

    if (method === 'POST' && pathname === '/api/attempts') {
      let body: unknown
      try {
        body = await readBody(req)
      } catch {
        sendJson(res, 400, { error: 'Invalid JSON body' })
        return
      }
      const result = createAttemptFromBody(body)
      if (!result.attempt) {
        sendJson(res, result.status ?? 400, { error: result.error ?? 'Invalid attempt' })
        return
      }
      db.attempts.push(result.attempt)
      saveDb()
      sendJson(res, 201, result.attempt)
      return
    }

    sendJson(res, 404, { error: `Not found: ${method} ${pathname}` })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error'
    sendJson(res, 500, { error: message })
  }
}

const server = createServer((req, res) => {
  void handleRequest(req, res)
})

server.listen(PORT, () => {
  console.log(`Mock API listening on http://localhost:${PORT}`)
  console.log(`DB file: ${DB_PATH}`)
})
