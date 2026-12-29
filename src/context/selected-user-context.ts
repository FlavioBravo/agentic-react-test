import { createContext } from 'react'

export interface SelectedUserContextValue {
  selectedUserId: string | null
  setSelectedUserId: (userId: string | null) => void
}

export const SelectedUserContext = createContext<SelectedUserContextValue | null>(null)
