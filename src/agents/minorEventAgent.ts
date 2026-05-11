import type { MLCEngine } from '@mlc-ai/web-llm'
import type { WorldState, ActiveEvent } from '../lib/worldState'
import { MINOR_EVENT_AGENT_SYSTEM } from '../lib/prompts'
import { repairJson } from '../lib/jsonUtils'

export interface MinorEventOutput {
  interject: boolean
  type: 'encounter' | 'incident' | 'none'
  description: string
  npc_needed: boolean
  scene_changed: boolean
  location_hint: string
}

export async function runMinorEventAgent(
  engine: MLCEngine,
  {
    playerInput,
    worldState,
    activeEvent,
  }: {
    playerInput: string
    worldState: WorldState
    activeEvent: ActiveEvent | null
  },
): Promise<MinorEventOutput> {
  const nextSteps = activeEvent?.outline.slice(0, 2) ?? []

  const context = {
    location: worldState.location,
    turn: worldState.turn,
    player_action: playerInput,
    active_event: activeEvent ? { name: activeEvent.name, next_steps: nextSteps } : null,
    known_npcs: Object.keys(worldState.npc_registry),
  }

  const result = await engine.chat.completions.create({
    messages: [
      { role: 'system', content: MINOR_EVENT_AGENT_SYSTEM },
      { role: 'user', content: JSON.stringify(context) },
    ],
    stream: false,
    temperature: 0.6,
    max_tokens: 120,
  })

  const raw = result.choices[0]?.message?.content ?? ''

  try {
    const parsed = JSON.parse(repairJson(raw))
    return {
      interject: parsed.interject ?? false,
      type: parsed.type === 'encounter' || parsed.type === 'incident' ? parsed.type : 'none',
      description: parsed.description ?? '',
      npc_needed: parsed.npc_needed ?? false,
      scene_changed: parsed.scene_changed ?? false,
      location_hint: parsed.location_hint ?? '',
    }
  } catch {
    return { interject: false, type: 'none', description: '', npc_needed: false, scene_changed: false, location_hint: '' }
  }
}
