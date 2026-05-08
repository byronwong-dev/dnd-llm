import type { MLCEngine } from '@mlc-ai/web-llm'
import { SCENE_AGENT_SYSTEM } from '../lib/prompts'
import { extractJson } from '../lib/jsonUtils'

export interface SceneAgentOutput {
  scene_map: string[][]
  scene_palette: Record<string, string>
  ascii_art: string[]
  atmosphere: 'dim' | 'bright' | 'danger' | 'magical'
}

function parseOutput(raw: string): SceneAgentOutput {
  const cleaned = extractJson(raw)
  const parsed = JSON.parse(cleaned)
  return {
    scene_map: parsed.scene_map ?? [],
    scene_palette: parsed.scene_palette ?? {},
    ascii_art: parsed.ascii_art ?? [],
    atmosphere: parsed.atmosphere ?? 'dim',
  }
}

export async function runSceneAgent(
  engine: MLCEngine,
  sceneDescription: string,
): Promise<SceneAgentOutput> {
  const messages: Array<{ role: 'system' | 'user'; content: string }> = [
    { role: 'system', content: SCENE_AGENT_SYSTEM },
    { role: 'user', content: `Generate a scene map for: ${sceneDescription}` },
  ]

  const response = await engine.chat.completions.create({
    messages,
    stream: false,
    temperature: 0.5,
    max_tokens: 1200,
  })

  const raw = response.choices[0]?.message?.content ?? ''

  try {
    return parseOutput(raw)
  } catch {
    // Retry
    const fix = await engine.chat.completions.create({
      messages: [
        ...messages,
        { role: 'assistant' as const, content: raw },
        { role: 'user' as const, content: 'Your response was not valid JSON. Output ONLY the corrected JSON, nothing else.' },
      ],
      stream: false,
      temperature: 0.1,
      max_tokens: 1200,
    })
    return parseOutput(fix.choices[0]?.message?.content ?? '{}')
  }
}
