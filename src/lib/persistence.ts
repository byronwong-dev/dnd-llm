import type { WorldState } from './worldState'

const STATE_KEY = 'rpg_state'
const SUMMARY_KEY = 'rpg_story_summary'

export function saveState(state: WorldState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state))
  } catch {
    // Storage quota exceeded — silently ignore
  }
}

export function loadState(): WorldState | null {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    return raw ? (JSON.parse(raw) as WorldState) : null
  } catch {
    return null
  }
}

export function saveSummary(summary: string): void {
  try {
    localStorage.setItem(SUMMARY_KEY, summary)
  } catch {
    // ignore
  }
}

export function clearSave(): void {
  localStorage.removeItem(STATE_KEY)
  localStorage.removeItem(SUMMARY_KEY)
}

export function hasSave(): boolean {
  return localStorage.getItem(STATE_KEY) !== null
}
