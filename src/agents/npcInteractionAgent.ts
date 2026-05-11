import type { MLCEngine } from '@mlc-ai/web-llm'
import type { NpcProfile } from '../lib/worldState'
import { NPC_INTERACTION_SYSTEM } from '../lib/prompts'
import { repairJson } from '../lib/jsonUtils'

export interface NpcInteractionOutput {
  name: string
  response?: string
  behavior: string
  relationship_delta: number
  profile: NpcProfile
}

export async function runNpcInteraction(
  engine: MLCEngine,
  {
    profile,
    input,
    narration,
    recentHistory,
  }: {
    profile: NpcProfile
    input: string
    narration: string
    recentHistory: Array<{ role: string; content: string }>
  },
): Promise<NpcInteractionOutput> {
  const characterBlock = `CHARACTER: ${profile.name}
Looks: ${profile.looks}
Speech: ${profile.speech_pattern}
Behavior: ${profile.behavior}
Motive: ${profile.motive}
Character: ${profile.character}
Relationship with player: ${profile.relationship > 0 ? 'friendly' : profile.relationship < -20 ? 'hostile' : 'neutral'}`

  const systemPrompt = `${NPC_INTERACTION_SYSTEM}\n\n${characterBlock}`

  const userPrompt = `Story beat: ${narration}\nPlayer action: ${input}`

  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: systemPrompt },
    ...recentHistory.slice(-2).map(h => ({ role: h.role as 'user' | 'assistant', content: h.content })),
    { role: 'user', content: userPrompt },
  ]

  const result = await engine.chat.completions.create({
    messages,
    stream: false,
    temperature: 0.75,
    max_tokens: 200,
  })

  const raw = result.choices[0]?.message?.content ?? ''
  try {
    const parsed = JSON.parse(repairJson(raw))
    return {
      name: profile.name,
      response: parsed.response,
      behavior: parsed.behavior ?? `${profile.name} reacts.`,
      relationship_delta: Math.max(-3, Math.min(3, parsed.relationship_delta ?? 0)),
      profile,
    }
  } catch {
    return {
      name: profile.name,
      behavior: `${profile.name} watches quietly.`,
      relationship_delta: 0,
      profile,
    }
  }
}
