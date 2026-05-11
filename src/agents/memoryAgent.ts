import type { MLCEngine } from '@mlc-ai/web-llm'
import type { WorldState } from '../lib/worldState'
import { MEMORY_AGENT_SYSTEM } from '../lib/prompts'
import { estimateMessagesTokens } from '../lib/tokenCounter'
import { extractJson } from '../lib/jsonUtils'

export interface MemoryOutput {
  summary: string
  keyFacts: string[]
  forgottenDetails: string[]
  tokensSaved: number
  inputTokens: number
  outputTokens: number
  ms: number
}

export async function runMemoryAgent(
  engine: MLCEngine,
  {
    history,
    worldState,
    onComplete,
    onError,
  }: {
    history: Array<{ role: 'user' | 'assistant'; content: string }>
    worldState: WorldState
    onComplete: (output: MemoryOutput) => void
    onError: (err: string) => void
  },
): Promise<void> {
  const start = Date.now()
  const tokensBefore = estimateMessagesTokens(history)

  const parts = [
    worldState.memory_summary ? `PREVIOUS SUMMARY:\n${worldState.memory_summary}` : '',
    worldState.key_facts.length > 0 ? `KEY FACTS:\n${worldState.key_facts.join('\n')}` : '',
    `CONVERSATION HISTORY TO COMPRESS:\n${history.map(m => `[${m.role}]: ${m.content}`).join('\n\n')}`,
  ].filter(Boolean)

  const messages = [
    { role: 'system' as const, content: MEMORY_AGENT_SYSTEM },
    { role: 'user' as const, content: parts.join('\n\n') },
  ]

  try {
    const response = await engine.chat.completions.create({
      messages,
      stream: false,
      temperature: 0.2,
      max_tokens: 800,
    })

    const inputTokens = response.usage?.prompt_tokens ?? 0
    const outputTokens = response.usage?.completion_tokens ?? 0
    const raw = response.choices[0]?.message?.content ?? ''

    let parsed: Record<string, unknown>
    try {
      parsed = JSON.parse(extractJson(raw))
    } catch (e) {
      onError(`JSON parse failed: ${String(e)}`)
      return
    }

    const summary = (parsed.summary as string) ?? ''
    const keyFacts = (parsed.key_facts as string[]) ?? []
    const forgottenDetails = (parsed.forgotten_details as string[]) ?? []
    const tokensAfter = estimateMessagesTokens([{ role: 'assistant', content: summary }])
    const tokensSaved = Math.max(0, tokensBefore - tokensAfter)

    window.dispatchEvent(new CustomEvent('memory:compacted', { detail: { tokensSaved, summary } }))

    onComplete({ summary, keyFacts, forgottenDetails, tokensSaved, inputTokens, outputTokens, ms: Date.now() - start })
  } catch (e) {
    onError(String(e))
  }
}
