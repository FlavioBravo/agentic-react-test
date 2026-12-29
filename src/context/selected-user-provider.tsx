import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { SelectedUserContext } from './selected-user-context'

const STORAGE_KEY = 'selected-user-id:v1'

function readStoredUserId(): string | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value && value.trim() ? value : null
  } catch {
    return null
  }
}

export function SelectedUserProvider({ children }: { children: ReactNode }) {
  const [selectedUserId, setSelectedUserIdState] = useState<string | null>(() =>
    readStoredUserId(),
  )

  const setSelectedUserId = useCallback((userId: string | null) => {
    setSelectedUserIdState(userId)
    try {
      if (userId) {
        localStorage.setItem(STORAGE_KEY, userId)
      } else {
        localStorage.removeItem(STORAGE_KEY)
      }
    } catch {
      // Ignore storage failures (private mode, quota, etc.)
    }
  }, [])

  const value = useMemo(
    () => ({ selectedUserId, setSelectedUserId }),
    [selectedUserId, setSelectedUserId],
  )

  return (
    <SelectedUserContext.Provider value={value}>{children}</SelectedUserContext.Provider>
  )
}
