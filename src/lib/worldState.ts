export interface Player {
  name: string
  hp: number
  gold: number
  inventory: string[]
  extra_stats: Record<string, number | string>
}

export interface ActiveEvent {
  name: string
  description: string
  progress: number       // 0–100
  severity: 'minor' | 'major'
  turns_hint: number
  outline: string[]      // 5–20 one-sentence potential future turns
}

export interface PlannedEvent {
  name: string
  description: string
  readiness: number      // 0–100, GM's internal readiness to introduce this arc
  severity: 'minor' | 'major'
}

export interface NpcProfile {
  name: string
  looks: string
  speech_pattern: string
  behavior: string       // general behavioral tendencies
  motive: string
  character: string      // personality traits
  backstory: string
  relationship: number   // -100 to 100 with player
}

export interface WorldState {
  player: Player
  location: string
  turn: number
  npc_relationships: Record<string, number>
  npc_registry: Record<string, NpcProfile>
  quest_flags: Record<string, boolean | string | number>
  history: Array<{ role: 'user' | 'assistant'; content: string }>
  memory_summary: string
  key_facts: string[]
  scene_description: string
  scene_map: string[][]
  scene_palette: Record<string, string>
  ascii_art: string[]
  atmosphere: 'dim' | 'bright' | 'danger' | 'magical' | 'foggy'
  active_event: ActiveEvent | null
  event_queue: PlannedEvent[]
}

export const initialWorldState: WorldState = {
  player: { name: '', hp: 100, gold: 10, inventory: [], extra_stats: {} },
  location: 'town_square',
  turn: 0,
  npc_relationships: {},
  npc_registry: {},
  quest_flags: {},
  history: [],
  memory_summary: '',
  key_facts: [],
  scene_description: 'A dimly lit town square at dusk. Stone cobbles, a flickering lantern.',
  scene_map: [],
  scene_palette: {},
  ascii_art: [],
  atmosphere: 'dim',
  active_event: null,
  event_queue: [],
}

export type WorldStateAction =
  | { type: 'SET_PLAYER_NAME'; name: string }
  | { type: 'APPLY_UPDATES'; updates: Partial<WorldState> }
  | { type: 'PUSH_HISTORY'; role: 'user' | 'assistant'; content: string }
  | { type: 'COMPACT_MEMORY'; summary: string; key_facts: string[] }
  | { type: 'LOAD_STATE'; state: WorldState }
  | { type: 'RESET' }

export function worldStateReducer(state: WorldState, action: WorldStateAction): WorldState {
  switch (action.type) {
    case 'SET_PLAYER_NAME':
      return { ...state, player: { ...state.player, name: action.name } }

    case 'APPLY_UPDATES': {
      const next = { ...state, ...action.updates }
      // Merge nested player object if provided
      if (action.updates.player) {
        next.player = { ...state.player, ...action.updates.player }
      }
      return next
    }

    case 'PUSH_HISTORY':
      return {
        ...state,
        history: [...state.history, { role: action.role, content: action.content }],
      }

    case 'COMPACT_MEMORY':
      return {
        ...state,
        history: [{ role: 'assistant', content: `[Story so far] ${action.summary}` }],
        memory_summary: action.summary,
        key_facts: action.key_facts,
      }

    case 'LOAD_STATE':
      return action.state

    case 'RESET':
      return { ...initialWorldState }

    default:
      return state
  }
}
