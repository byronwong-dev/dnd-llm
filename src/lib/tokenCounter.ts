// Rough token estimate: ~4 chars per token (good enough for trigger logic)
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4)
}

export function estimateMessagesTokens(
  messages: Array<{ role: string; content: string }>,
): number {
  return messages.reduce((sum, m) => sum + estimateTokens(m.content) + 4, 0)
}

export function contextWindowPercent(usedTokens: number, contextSize: number): number {
  return Math.min(100, Math.round((usedTokens / contextSize) * 100))
}

export const COMPACTION_THRESHOLD = 0.70
