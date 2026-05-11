import type { MLCEngine } from '@mlc-ai/web-llm'
import type { NpcProfile } from '../lib/worldState'
import { NPC_GENERATOR_SYSTEM } from '../lib/prompts'
import { repairJson } from '../lib/jsonUtils'

export async function runNpcGenerator(
  engine: MLCEngine,
  {
    name,
    location,
    context,
  }: {
    name: string
    location: string
    context: string
  },
): Promise<NpcProfile> {
  const prompt = `Create a character named "${name}" appearing in: ${location}.\nStory context: ${context}`

  const result = await engine.chat.completions.create({
    messages: [
      { role: 'system', content: NPC_GENERATOR_SYSTEM },
      { role: 'user', content: prompt },
    ],
    stream: false,
    temperature: 0.85,
    max_tokens: 300,
  })

  const raw = result.choices[0]?.message?.content ?? ''
  try {
    const parsed = JSON.parse(repairJson(raw))
    return {
      name: parsed.name ?? name,
      looks: parsed.looks ?? '',
      speech_pattern: parsed.speech_pattern ?? '',
      behavior: parsed.behavior ?? '',
      motive: parsed.motive ?? '',
      character: parsed.character ?? '',
      backstory: parsed.backstory ?? '',
      relationship: 0,
    }
  } catch {
    return {
      name,
      looks: 'A figure of indeterminate appearance.',
      speech_pattern: 'speaks plainly',
      behavior: 'watchful and reserved',
      motive: 'unknown',
      character: 'enigmatic',
      backstory: 'Their past is a mystery.',
      relationship: 0,
    }
  }
}
