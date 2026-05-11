import type { MLCEngine } from '@mlc-ai/web-llm'
import type { WorldState, ActiveEvent } from '../lib/worldState'
import { NARRATOR_AGENT_SYSTEM } from '../lib/prompts'

export async function runNarratorAgent(
  engine: MLCEngine,
  {
    playerInput,
    worldState,
    activeEvent,
    minorEventDescription,
    onToken,
  }: {
    playerInput: string
    worldState: WorldState
    activeEvent: ActiveEvent | null
    minorEventDescription: string
    onToken: (token: string) => void
  },
): Promise<string> {
  const nextOutlineStep = activeEvent?.outline[0] ?? ''

  const parts: string[] = [
    `Location: ${worldState.location.replace(/_/g, ' ')}`,
    activeEvent ? `Story arc: ${activeEvent.name}` : '',
    nextOutlineStep ? `Story direction: ${nextOutlineStep}` : '',
    minorEventDescription ? `This turn: ${minorEventDescription}` : '',
    worldState.history.length > 0
      ? `Previous beat: ${worldState.history[worldState.history.length - 1]?.content.slice(0, 120)}`
      : '',
    `Player action: ${playerInput}`,
    'Write the narration:',
  ]

  const userMessage = parts.filter(Boolean).join('\n')

  const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
    { role: 'system', content: NARRATOR_AGENT_SYSTEM },
    { role: 'user', content: userMessage },
  ]

  let accumulated = ''

  const stream = await engine.chat.completions.create({
    messages,
    stream: true,
    temperature: 0.85,
    max_tokens: 200,
  })

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content ?? ''
    if (delta) {
      accumulated += delta
      onToken(delta)
    }
  }

  return accumulated.trim()
}
