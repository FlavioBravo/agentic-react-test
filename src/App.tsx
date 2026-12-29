import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { SelectedUserProvider } from './context/selected-user-provider'
import CategoryQuizzesPage from './pages/category-quizzes-page'
import CreateQuizPage from './pages/create-quiz-page'
import HomePage from './pages/home-page'
import TakeQuizPage from './pages/take-quiz-page'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/quizzes/create" element={<CreateQuizPage />} />
      <Route path="/categories/:categoryId" element={<CategoryQuizzesPage />} />
      <Route path="/quizzes/:quizId" element={<TakeQuizPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <SelectedUserProvider>
        <AppRoutes />
      </SelectedUserProvider>
    </BrowserRouter>
  )
}
