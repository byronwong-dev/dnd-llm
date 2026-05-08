import type { MLCEngine } from '@mlc-ai/web-llm'
import type { WorldState } from '../lib/worldState'
import type { AgentStatus, TurnMetric } from '../hooks/useMetrics'
import { runStoryAgent } from './storyAgent'
import { runSceneAgent } from './sceneAgent'
import { runMemoryAgent } from './memoryAgent'
import { estimateMessagesTokens, estimateTokens, COMPACTION_THRESHOLD } from '../lib/tokenCounter'

export interface OrchestratorCallbacks {
  onAgentStatus: (agent: 'story' | 'scene' | 'memory', status: AgentStatus, detail?: string) => void
  onStoryToken: (token: string) => void
  onTurnComplete: (narration: string, updates: Partial<WorldState>, turnMetric: TurnMetric) => void
  onCompaction: (tokensSaved: number, summary: string) => void
  onError: (msg: string) => void
}

export async function runTurn(
  engine: MLCEngine,
  state: WorldState,
  playerInput: string,
  contextSize: number,
  callbacks: OrchestratorCallbacks,
): Promise<void> {
  const turnStart = Date.now()
  const updates: Partial<WorldState> = {}
  let storyNarration = ''

  // ── Story Agent ──────────────────────────────────────────────
  callbacks.onAgentStatus('story', 'thinking')
  let storyTokensOut = 0
  let storyDoneMs = 0

  await new Promise<void>((resolve) => {
    runStoryAgent(
      engine,
      state,
      playerInput,
      (token) => {
        storyTokensOut++
        callbacks.onAgentStatus('story', 'streaming')
        callbacks.onStoryToken(token)
      },
      (output) => {
        storyDoneMs = Date.now() - turnStart
        storyNarration = output.narration
        callbacks.onAgentStatus('story', 'done', output.internal_note)
        Object.assign(updates, output.world_state_updates, {
          scene_description: output.scene_description,
          quick_actions: output.quick_actions,
        })
        resolve()
      },
      (err) => {
        callbacks.onAgentStatus('story', 'error', err)
        callbacks.onError(err)
        resolve()
      },
    )
  })

  // ── Scene Agent ──────────────────────────────────────────────
  const sceneDesc = (updates.scene_description as string | undefined) ?? state.scene_description
  callbacks.onAgentStatus('scene', 'thinking')

  try {
    const sceneOutput = await runSceneAgent(engine, sceneDesc)
    callbacks.onAgentStatus('scene', 'done')
    Object.assign(updates, {
      scene_map: sceneOutput.scene_map,
      scene_palette: sceneOutput.scene_palette,
      ascii_art: sceneOutput.ascii_art,
      atmosphere: sceneOutput.atmosphere,
    })
  } catch (e) {
    const msg = `Scene agent failed: ${String(e)}`
    callbacks.onAgentStatus('scene', 'error', msg)
    callbacks.onError(msg)
  }

  // ── Memory compaction check ───────────────────────────────────
  const historyForNext = [
    ...state.history,
    { role: 'user' as const, content: playerInput },
    { role: 'assistant' as const, content: updates.scene_description ?? '' },
  ]
  const storySystemTokens = estimateTokens(
    JSON.stringify({ player: state.player, location: state.location })
  )
  const totalEstimated = estimateMessagesTokens(historyForNext) + storySystemTokens
  const threshold = Math.floor(contextSize * COMPACTION_THRESHOLD)

  let compactionEvent: { tokensSaved: number; summary: string } | null = null

  if (totalEstimated >= threshold) {
    callbacks.onAgentStatus('memory', 'thinking', 'Compacting memory...')
    try {
      const memOutput = await runMemoryAgent(engine, state.history, state.memory_summary)
      callbacks.onAgentStatus('memory', 'done', `Saved ~${memOutput.tokens_saved} tokens`)
      updates.memory_summary = memOutput.summary
      updates.key_facts = memOutput.key_facts
      // History will be replaced by the reducer via COMPACT_MEMORY action
      compactionEvent = { tokensSaved: memOutput.tokens_saved, summary: memOutput.summary }
    } catch (e) {
      const msg = `Memory agent failed: ${String(e)}`
      callbacks.onAgentStatus('memory', 'error', msg)
      callbacks.onError(msg)
    }
  } else {
    callbacks.onAgentStatus('memory', 'idle')
  }

  const totalMs = Date.now() - turnStart
  const storyTokensIn = estimateMessagesTokens(state.history) + storySystemTokens

  const turnMetric: TurnMetric = {
    turn: state.turn + 1,
    storyTokensIn,
    storyTokensOut,
    sceneTokensOut: 80,
    totalMs,
    storyMs: storyDoneMs,
    compacted: compactionEvent !== null,
    contextPct: Math.round((totalEstimated / contextSize) * 100),
  }

  callbacks.onTurnComplete(storyNarration, updates, turnMetric)

  if (compactionEvent) {
    callbacks.onCompaction(compactionEvent.tokensSaved, compactionEvent.summary)
  }
}
