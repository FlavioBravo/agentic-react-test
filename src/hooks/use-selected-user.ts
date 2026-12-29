import { useContext } from 'react'
import { SelectedUserContext } from '../context/selected-user-context'

export function useSelectedUser() {
  const context = useContext(SelectedUserContext)
  if (!context) {
    throw new Error('useSelectedUser must be used within SelectedUserProvider')
  }
  return context
}
