import type { MLCEngine } from '@mlc-ai/web-llm'
import type { WorldState } from '../lib/worldState'
import { INVENTORY_AGENT_SYSTEM } from '../lib/prompts'
import { repairJson } from '../lib/jsonUtils'

export interface InventoryAgentOutput {
  inventory_add: string[]
  inventory_remove: string[]
  item_note: string
}

export async function runInventoryAgent(
  engine: MLCEngine,
  {
    input,
    worldState,
  }: {
    input: string
    worldState: WorldState
  },
): Promise<InventoryAgentOutput> {
  const prompt = `Current inventory: ${JSON.stringify(worldState.player.inventory)}\nPlayer action: ${input}`

  const result = await engine.chat.completions.create({
    messages: [
      { role: 'system', content: INVENTORY_AGENT_SYSTEM },
      { role: 'user', content: prompt },
    ],
    stream: false,
    temperature: 0.3,
    max_tokens: 120,
  })

  const raw = result.choices[0]?.message?.content ?? ''
  try {
    const parsed = JSON.parse(repairJson(raw))
    return {
      inventory_add: parsed.inventory_add ?? [],
      inventory_remove: parsed.inventory_remove ?? [],
      item_note: parsed.item_note ?? '',
    }
  } catch {
    return { inventory_add: [], inventory_remove: [], item_note: '' }
  }
}
