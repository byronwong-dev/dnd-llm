import type { MLCEngine } from '@mlc-ai/web-llm'
import { MEMORY_AGENT_SYSTEM } from '../lib/prompts'
import { estimateMessagesTokens } from '../lib/tokenCounter'
import { extractJson } from '../lib/jsonUtils'

export interface MemoryAgentOutput {
  summary: string
  key_facts: string[]
  forgotten_details: string[]
  tokens_saved: number
}

export async function runMemoryAgent(
  engine: MLCEngine,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  memorySummary: string,
): Promise<MemoryAgentOutput> {
  const tokensBefore = estimateMessagesTokens(history)

  const historyText = history.map(m => `[${m.role}]: ${m.content}`).join('\n\n')
  const previousSummary = memorySummary
    ? `PREVIOUS SUMMARY:\n${memorySummary}\n\n`
    : ''

  const messages: Array<{ role: 'system' | 'user'; content: string }> = [
    { role: 'system', content: MEMORY_AGENT_SYSTEM },
    {
      role: 'user',
      content: `${previousSummary}CONVERSATION HISTORY TO COMPRESS:\n${historyText}`,
    },
  ]

  const response = await engine.chat.completions.create({
    messages,
    stream: false,
    temperature: 0.2,
    max_tokens: 800,
  })

  const raw = response.choices[0]?.message?.content ?? ''
  const cleaned = extractJson(raw)

  try {
    const parsed = JSON.parse(cleaned)
    const tokensAfter = estimateMessagesTokens([{ role: 'assistant', content: parsed.summary ?? '' }])
    return {
      summary: parsed.summary ?? '',
      key_facts: parsed.key_facts ?? [],
      forgotten_details: parsed.forgotten_details ?? [],
      tokens_saved: tokensBefore - tokensAfter,
    }
  } catch {
    return {
      summary: raw,
      key_facts: [],
      forgotten_details: [],
      tokens_saved: 0,
    }
  }
}
