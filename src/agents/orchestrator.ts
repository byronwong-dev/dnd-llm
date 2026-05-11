import type { Dispatch } from 'react'
import type { WorldState, WorldStateAction } from '../lib/worldState'
import type { AgentStatus, TurnMetric } from '../hooks/useMetrics'
import { getEngine } from '../lib/webllm'
import { runStoryAgent } from './storyAgent'
import { runSceneAgent } from './sceneAgent'
import { runMemoryAgent } from './memoryAgent'
import { estimateMessagesTokens, estimateTokens } from '../lib/tokenCounter'

type AgentName = 'story' | 'scene' | 'memory'

export interface RunTurnOptions {
  worldState: WorldState
  playerInput: string
  dispatch: Dispatch<WorldStateAction>
  addTurnMetrics: (metric: TurnMetric) => void
  onAgentStatus: (agent: AgentName, status: AgentStatus, detail?: string) => void
  onStoryToken?: (token: string) => void
  onError?: (msg: string) => void
}

export interface RunTurnResult {
  narration: string
  quickActions: string[]
  sceneChanged: boolean
}

export async function runTurn({
  worldState,
  playerInput,
  dispatch,
  addTurnMetrics,
  onAgentStatus,
  onStoryToken,
  onError,
}: RunTurnOptions): Promise<RunTurnResult> {
  const engine = getEngine()
  if (!engine) throw new Error('Engine not ready')

  const turnStart = Date.now()
  let narration = ''
  let quickActions: string[] = []
  let sceneChanged = false
  let sceneDescription = worldState.scene_description
  let storyTokensOut = 0
  let storyMs = 0
  let sceneTokens = 0

  // ── STEP 1: Story Agent ─────────────────────────────────────
  onAgentStatus('story', 'thinking')

  await new Promise<void>((resolve) => {
    runStoryAgent(
      engine,
      worldState,
      playerInput,
      (token) => {
        storyTokensOut++
        // Throttle status updates to every 10 tokens to avoid excessive re-renders
        if (storyTokensOut === 1 || storyTokensOut % 10 === 0) {
          onAgentStatus('story', 'streaming', `${storyTokensOut} tok`)
        }
        onStoryToken?.(token)
      },
      (output) => {
        storyMs = Date.now() - turnStart
        narration = output.narration
        quickActions = output.quick_actions
        sceneChanged = output.scene_changed
        sceneDescription = output.scene_description || worldState.scene_description

        dispatch({
          type: 'APPLY_UPDATES',
          updates: {
            ...output.world_state_updates,
            scene_description: output.scene_description,
            quick_actions: output.quick_actions,
            turn: worldState.turn + 1,
          },
        })
        dispatch({ type: 'PUSH_HISTORY', role: 'user', content: playerInput })
        dispatch({ type: 'PUSH_HISTORY', role: 'assistant', content: output.narration })

        onAgentStatus('story', 'done', output.internal_note)
        resolve()
      },
      (err) => {
        onAgentStatus('story', 'error')
        onError?.(err)
        resolve()
      },
    )
  })

  // ── STEP 2: Memory Agent (fire and forget) ──────────────────
  if (worldState.history.length >= 6) {
    onAgentStatus('memory', 'thinking')
    runMemoryAgent(engine, {
      history: worldState.history,
      worldState,
      onComplete: (memOutput) => {
        dispatch({ type: 'COMPACT_MEMORY', summary: memOutput.summary, key_facts: memOutput.keyFacts })
        onAgentStatus('memory', 'done', `~${memOutput.tokensSaved} tokens freed`)
      },
      onError: (err) => {
        onAgentStatus('memory', 'error')
        console.error('[memory]', err)
      },
    })
  } else {
    onAgentStatus('memory', 'idle')
  }

  // ── STEP 3: Scene Agent (conditional) ───────────────────────
  if (sceneChanged) {
    onAgentStatus('scene', 'thinking')
    await new Promise<void>((resolve) => {
      runSceneAgent(engine, {
        sceneDescription,
        onToolCall: ({ name }) => {
          onAgentStatus('scene', 'thinking', name)
        },
        onComplete: (sceneOutput) => {
          sceneTokens = sceneOutput.inputTokens + sceneOutput.outputTokens
          dispatch({
            type: 'APPLY_UPDATES',
            updates: {
              scene_map: sceneOutput.sceneMap,
              scene_palette: sceneOutput.palette,
              atmosphere: sceneOutput.atmosphere,
            },
          })
          onAgentStatus('scene', 'done')
          resolve()
        },
        onError: (err) => {
          onAgentStatus('scene', 'error')
          console.error('[scene]', err)
          resolve()
        },
      })
    })
  } else {
    onAgentStatus('scene', 'idle')
  }

  // ── STEP 4: Finalize ─────────────────────────────────────────
  const storyTokensIn =
    estimateMessagesTokens(worldState.history) +
    estimateTokens(JSON.stringify({ player: worldState.player, location: worldState.location }))

  addTurnMetrics({
    turn: worldState.turn + 1,
    storyTokensIn,
    storyTokensOut,
    sceneTokensOut: sceneTokens,
    totalMs: Date.now() - turnStart,
    storyMs,
    compacted: worldState.history.length >= 6,
    contextPct: 0,
  })

  return { narration, quickActions, sceneChanged }
}

export function shouldRegenerateScene(
  prevLocation: string,
  newLocation: string,
  _questFlags: Record<string, boolean | string | number>,
): boolean {
  return prevLocation !== newLocation
}
