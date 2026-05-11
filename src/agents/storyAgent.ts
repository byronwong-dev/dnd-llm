import type { MLCEngine } from '@mlc-ai/web-llm'
import type { WorldState } from '../lib/worldState'
import { STORY_AGENT_SYSTEM } from '../lib/prompts'
import { extractJson } from '../lib/jsonUtils'

export interface StoryAgentOutput {
  narration: string
  world_state_updates: Partial<WorldState>
  quick_actions: string[]
  scene_description: string
  scene_changed: boolean
  internal_note: string
}

function buildUserMessage(state: WorldState, playerInput: string): string {
  const context = {
    player: state.player,
    location: state.location,
    turn: state.turn,
    npc_relationships: state.npc_relationships,
    quest_flags: state.quest_flags,
    key_facts: state.key_facts,
    memory_summary: state.memory_summary || undefined,
  }
  return `WORLD STATE:\n${JSON.stringify(context, null, 2)}\n\nPLAYER INPUT: ${playerInput}`
}

function parseOutput(raw: string): StoryAgentOutput {
  const cleaned = extractJson(raw)
  const parsed = JSON.parse(cleaned)
  return {
    narration: parsed.narration ?? '',
    world_state_updates: parsed.world_state_updates ?? {},
    quick_actions: parsed.quick_actions ?? [],
    scene_description: parsed.scene_description ?? '',
    scene_changed: parsed.scene_changed ?? false,
    internal_note: parsed.internal_note ?? '',
  }
}

export async function runStoryAgent(
  engine: MLCEngine,
  state: WorldState,
  playerInput: string,
  onToken: (token: string) => void,
  onComplete: (output: StoryAgentOutput) => void,
  onError: (err: string) => void,
): Promise<void> {
  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: STORY_AGENT_SYSTEM },
    ...state.history.map(h => ({ role: h.role as 'user' | 'assistant', content: h.content })),
    { role: 'user', content: buildUserMessage(state, playerInput) },
  ]

  let accumulated = ''

  try {
    const stream = await engine.chat.completions.create({
      messages,
      stream: true,
      temperature: 0.8,
      max_tokens: 1024,
    })

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content ?? ''
      if (delta) {
        accumulated += delta
        onToken(delta)
      }
    }

    // Parse with one retry
    try {
      onComplete(parseOutput(accumulated))
    } catch {
      // Retry: ask model to fix JSON
      const fix = await engine.chat.completions.create({
        messages: [
          ...messages,
          { role: 'assistant', content: accumulated },
          { role: 'user', content: 'Your response was not valid JSON. Output ONLY the corrected JSON, nothing else.' },
        ],
        stream: false,
        temperature: 0.1,
        max_tokens: 1024,
      })
      const fixedRaw = fix.choices[0]?.message?.content ?? ''
      try {
        onComplete(parseOutput(fixedRaw))
      } catch (e2) {
        onError(`JSON parse failed after retry: ${String(e2)}`)
      }
    }
  } catch (e) {
    onError(String(e))
  }
}
