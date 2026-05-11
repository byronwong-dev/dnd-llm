import type { MLCEngine } from '@mlc-ai/web-llm'
import type { WorldState, ActiveEvent, PlannedEvent } from '../lib/worldState'
import { MAJOR_EVENT_AGENT_SYSTEM } from '../lib/prompts'
import { repairJson } from '../lib/jsonUtils'

export interface MajorEventOutput {
  active_event: ActiveEvent
  event_queue: PlannedEvent[]
}

export async function runMajorEventAgent(
  engine: MLCEngine,
  { worldState }: { worldState: WorldState },
): Promise<MajorEventOutput> {
  const context = {
    location: worldState.location,
    turn: worldState.turn,
    player_name: worldState.player.name,
    key_facts: worldState.key_facts.slice(0, 5),
    memory_summary: worldState.memory_summary || undefined,
    current_event: worldState.active_event
      ? {
          name: worldState.active_event.name,
          progress: worldState.active_event.progress,
          turns_hint: worldState.active_event.turns_hint,
        }
      : null,
    event_queue: worldState.event_queue,
    known_npcs: Object.keys(worldState.npc_registry),
  }

  const result = await engine.chat.completions.create({
    messages: [
      { role: 'system', content: MAJOR_EVENT_AGENT_SYSTEM },
      { role: 'user', content: JSON.stringify(context) },
    ],
    stream: false,
    temperature: 0.75,
    max_tokens: 500,
  })

  const raw = result.choices[0]?.message?.content ?? ''

  try {
    const parsed = JSON.parse(repairJson(raw))
    const ae = parsed.active_event ?? {}
    return {
      active_event: {
        name: ae.name ?? 'Unknown Arc',
        description: ae.description ?? '',
        progress: ae.progress ?? 0,
        severity: ae.severity === 'major' ? 'major' : 'minor',
        turns_hint: ae.turns_hint ?? 10,
        outline: Array.isArray(ae.outline) ? ae.outline : [],
      },
      event_queue: Array.isArray(parsed.event_queue) ? parsed.event_queue : worldState.event_queue,
    }
  } catch {
    // Fallback: keep existing event or create a placeholder
    return {
      active_event: worldState.active_event ?? {
        name: 'A shadow stirs',
        description: 'Something is brewing in the realm',
        progress: 0,
        severity: 'minor',
        turns_hint: 10,
        outline: ['Strange things begin to happen around the player'],
      },
      event_queue: worldState.event_queue,
    }
  }
}
