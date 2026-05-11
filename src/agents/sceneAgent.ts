import type { MLCEngine } from '@mlc-ai/web-llm'
import { DEFAULT_PALETTE, TOOL_DEFINITIONS, applyToolCall } from '../lib/sceneTools'

type Atmosphere = 'dim' | 'bright' | 'danger' | 'magical' | 'foggy'

const SYSTEM_PROMPT = `You are a pixel art scene composer for a medieval fantasy text RPG.
You draw scenes by calling tools. Rules:
1. ALWAYS call set_background first
2. Build the scene with 8-15 tool calls total — enough to feel rich, not cluttered
3. ALWAYS call place_player somewhere walkable
4. ALWAYS call set_atmosphere last
5. Grid is 20 columns (x) × 12 rows (y). Top-left is 0,0.
6. Row 0-2 = sky/background, Row 3-8 = midground, Row 9-11 = foreground/floor
7. Never stack two elements on the same cell
8. Call tools only — no text response`

const TOOLS = TOOL_DEFINITIONS.map(t => ({
  type: 'function' as const,
  function: { name: t.name, description: t.description, parameters: t.input_schema },
}))

export interface SceneToolCall {
  name: string
  input: Record<string, unknown>
}

export interface SceneAgentOutput {
  sceneMap: string[][]
  palette: Record<string, string>
  atmosphere: Atmosphere
  inputTokens: number
  outputTokens: number
  ms: number
}

function makeGrid(): string[][] {
  return Array.from({ length: 12 }, () => Array(20).fill('.'))
}

export async function runSceneAgent(
  engine: MLCEngine,
  {
    sceneDescription,
    onToolCall,
    onComplete,
    onError,
  }: {
    sceneDescription: string
    currentAtmosphere?: Atmosphere
    onToolCall: (call: SceneToolCall) => void
    onComplete: (output: SceneAgentOutput) => void
    onError: (err: string) => void
  },
): Promise<void> {
  const start = Date.now()
  const grid = makeGrid()
  let atmosphere: Atmosphere = 'dim'
  let totalIn = 0
  let totalOut = 0
  let callCount = 0

  // Using any[] to accommodate tool-specific message shapes (tool_calls, tool_call_id)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const msgs: any[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: `Draw a scene for: ${sceneDescription}` },
  ]

  try {
    while (callCount < 15) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const res = await (engine.chat.completions.create as any)({
        messages: msgs,
        tools: TOOLS,
        tool_choice: 'required',
        stream: false,
        temperature: 0.5,
        max_tokens: 256,
      })

      totalIn += res.usage?.prompt_tokens ?? 0
      totalOut += res.usage?.completion_tokens ?? 0

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const toolCalls: any[] = res.choices?.[0]?.message?.tool_calls ?? []
      if (toolCalls.length === 0) break

      msgs.push({ role: 'assistant', content: null, tool_calls: toolCalls })

      let done = false
      for (const tc of toolCalls) {
        const name: string = tc.function?.name ?? ''
        let input: Record<string, unknown> = {}
        try { input = JSON.parse(tc.function?.arguments ?? '{}') } catch { /* malformed args */ }

        onToolCall({ name, input })
        applyToolCall(grid, name, input)

        if (name === 'set_atmosphere') {
          atmosphere = (input.mood as Atmosphere) ?? 'dim'
          done = true
        }

        msgs.push({ role: 'tool', content: 'done', tool_call_id: tc.id })
        callCount++
        if (done || callCount >= 15) break
      }

      if (done || callCount >= 15) break
    }

    onComplete({
      sceneMap: grid,
      palette: { ...DEFAULT_PALETTE },
      atmosphere,
      inputTokens: totalIn,
      outputTokens: totalOut,
      ms: Date.now() - start,
    })
  } catch (e) {
    onError(String(e))
  }
}
