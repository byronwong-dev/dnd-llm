import { useReducer, useCallback } from 'react'
import { worldStateReducer, initialWorldState } from '../lib/worldState'
import type { WorldState } from '../lib/worldState'
import { saveState, loadState, saveSummary } from '../lib/persistence'

export function useGameState() {
  const [state, dispatch] = useReducer(worldStateReducer, initialWorldState)

  const setPlayerName = useCallback((name: string) => {
    dispatch({ type: 'SET_PLAYER_NAME', name })
  }, [])

  const applyUpdates = useCallback((updates: Partial<WorldState>) => {
    dispatch({ type: 'APPLY_UPDATES', updates })
  }, [])

  const pushHistory = useCallback((role: 'user' | 'assistant', content: string) => {
    dispatch({ type: 'PUSH_HISTORY', role, content })
  }, [])

  const compactMemory = useCallback((summary: string, key_facts: string[]) => {
    dispatch({ type: 'COMPACT_MEMORY', summary, key_facts })
    saveSummary(summary)
  }, [])

  const persistState = useCallback((updatedState: WorldState) => {
    saveState(updatedState)
  }, [])

  const loadSavedState = useCallback(() => {
    const saved = loadState()
    if (saved) {
      dispatch({ type: 'LOAD_STATE', state: saved })
      return true
    }
    return false
  }, [])

  const resetGame = useCallback(() => {
    dispatch({ type: 'RESET' })
  }, [])

  return {
    state,
    dispatch,
    setPlayerName,
    applyUpdates,
    pushHistory,
    compactMemory,
    persistState,
    loadSavedState,
    resetGame,
  }
}
