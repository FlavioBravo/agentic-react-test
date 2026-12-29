export interface User {
  id: string
  name: string
}

export interface Category {
  id: string
  slug: string
  name: string
  description: string
}

export interface QuizOption {
  id: string
  text: string
}

export interface Question {
  id: string
  prompt: string
  options: QuizOption[]
  correctOptionId: string
  explanation: string
}

export interface Quiz {
  id: string
  categoryId: string
  title: string
  description: string
  questions: Question[]
}

export interface QuizSummary {
  id: string
  categoryId: string
  title: string
  description: string
  questionCount: number
}

export interface AttemptAnswer {
  questionId: string
  selectedOptionId: string
  isCorrect: boolean
}

export interface Attempt {
  id: string
  userId: string
  quizId: string
  score: number
  total: number
  percentage: number
  answers: AttemptAnswer[]
  completedAt: string
}

export interface Database {
  users: User[]
  categories: Category[]
  quizzes: Quiz[]
  attempts: Attempt[]
}
