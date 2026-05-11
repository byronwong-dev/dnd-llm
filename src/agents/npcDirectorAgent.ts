import type { MLCEngine } from '@mlc-ai/web-llm'
import type { WorldState } from '../lib/worldState'
import { NPC_DIRECTOR_SYSTEM } from '../lib/prompts'
import { repairJson } from '../lib/jsonUtils'

export interface NpcActorDirective {
  name: string
  is_new: boolean
  reason: string
}

export interface NpcDirectorOutput {
  actors: NpcActorDirective[]
  suppress: boolean
}

export async function runNpcDirector(
  engine: MLCEngine,
  {
    input,
    narration,
    worldState,
  }: {
    input: string
    narration: string
    worldState: WorldState
  },
): Promise<NpcDirectorOutput> {
  const knownNpcs = Object.keys(worldState.npc_registry)
  const context = {
    location: worldState.location,
    known_npcs: knownNpcs,
    active_event: worldState.active_event?.name ?? null,
    player_action: input,
    story_beat: narration,
  }

  const result = await engine.chat.completions.create({
    messages: [
      { role: 'system', content: NPC_DIRECTOR_SYSTEM },
      { role: 'user', content: JSON.stringify(context) },
    ],
    stream: false,
    temperature: 0.6,
    max_tokens: 150,
  })

  const raw = result.choices[0]?.message?.content ?? ''
  try {
    const parsed = JSON.parse(repairJson(raw))
    return {
      actors: parsed.actors ?? [],
      suppress: parsed.suppress ?? true,
    }
  } catch {
    return { actors: [], suppress: true }
  }
}
