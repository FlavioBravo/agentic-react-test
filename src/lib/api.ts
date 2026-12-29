import type { Attempt, Category, Quiz, QuizSummary, User } from '../types/quiz'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export interface CreateQuizInput {
  categoryId: string
  title: string
  description: string
  questions: Array<{
    prompt: string
    options: Array<{ id: string; text: string }>
    correctOptionId: string
    explanation: string
  }>
}

interface RequestOptions {
  method?: 'GET' | 'POST'
  body?: unknown
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body } = options

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'Unable to reach the API. Is the mock server running?')
  }

  let parsed: unknown = null
  const text = await response.text()
  if (text) {
    try {
      parsed = JSON.parse(text) as unknown
    } catch {
      parsed = null
    }
  }

  if (!response.ok) {
    const message =
      typeof parsed === 'object' &&
      parsed !== null &&
      'error' in parsed &&
      typeof (parsed as { error: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : `Request failed (${response.status})`
    throw new ApiError(response.status, message)
  }

  return parsed as T
}

export function getUsers(): Promise<User[]> {
  return request<User[]>('/api/users')
}

export function getCategories(): Promise<Category[]> {
  return request<Category[]>('/api/categories')
}

export function getCategory(categoryId: string): Promise<Category> {
  return request<Category>(`/api/categories/${encodeURIComponent(categoryId)}`)
}

export function getQuizzes(categoryId?: string): Promise<QuizSummary[]> {
  const query = categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : ''
  return request<QuizSummary[]>(`/api/quizzes${query}`)
}

export function createQuiz(input: CreateQuizInput): Promise<Quiz> {
  return request<Quiz>('/api/quizzes', { method: 'POST', body: input })
}

export function getQuiz(quizId: string): Promise<Quiz> {
  return request<Quiz>(`/api/quizzes/${encodeURIComponent(quizId)}`)
}

export interface CreateAttemptInput {
  userId: string
  quizId: string
  score: number
  total: number
  percentage: number
  answers: Attempt['answers']
  completedAt: string
}

export function createAttempt(input: CreateAttemptInput): Promise<Attempt> {
  return request<Attempt>('/api/attempts', { method: 'POST', body: input })
}

export function getAttempts(userId: string): Promise<Attempt[]> {
  return request<Attempt[]>(`/api/attempts?userId=${encodeURIComponent(userId)}`)
}
