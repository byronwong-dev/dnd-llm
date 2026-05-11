import type { Dispatch } from 'react'
import type { WorldState, WorldStateAction, ActiveEvent, NpcProfile } from '../lib/worldState'
import type { AgentStatus, TurnMetric } from '../hooks/useMetrics'
import { getEngine } from '../lib/webllm'
import { runMajorEventAgent } from './majorEventAgent'
import { runMinorEventAgent } from './minorEventAgent'
import { runNarratorAgent } from './narratorAgent'
import { runSceneAgent } from './sceneAgent'
import { runMemoryAgent } from './memoryAgent'
import { runNpcDirector } from './npcDirectorAgent'
import { runNpcGenerator } from './npcGeneratorAgent'
import { runNpcInteraction } from './npcInteractionAgent'
import type { NpcInteractionOutput } from './npcInteractionAgent'
import { runInventoryAgent } from './inventoryAgent'
import type { InventoryAgentOutput } from './inventoryAgent'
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
  sceneChanged: boolean
}

// ── Detection helpers ────────────────────────────────────────────────────────

const NPC_KEYWORDS = ['talk','speak','ask','tell','say','hello','greet','approach','merchant','innkeeper','guard','bartender','attack','fight','flee','follow','watch']
const ITEM_KEYWORDS = ['pick','take','grab','use','buy','sell','drop','equip','open','loot','item','give','carry','drink','eat','read']

function needsNpcPipeline(input: string, minorNpcNeeded: boolean): boolean {
  if (minorNpcNeeded) return true
  const lower = input.toLowerCase()
  return NPC_KEYWORDS.some(k => lower.includes(k))
}

function needsInventoryPipeline(input: string): boolean {
  const lower = input.toLowerCase()
  return ITEM_KEYWORDS.some(k => lower.includes(k)) || lower.includes('inventory')
}

// ── Merge helpers ────────────────────────────────────────────────────────────

function mergeNpcRegistry(
  existing: Record<string, NpcProfile>,
  interactions: NpcInteractionOutput[],
): Record<string, NpcProfile> {
  const updated = { ...existing }
  for (const interaction of interactions) {
    const prev = updated[interaction.name]
    const base = interaction.profile
    updated[interaction.name] = {
      ...base,
      relationship: Math.max(-100, Math.min(100,
        (prev?.relationship ?? base.relationship) + interaction.relationship_delta
      )),
    }
  }
  return updated
}

function mergePlayerInventory(
  worldState: WorldState,
  inventoryUpdates: InventoryAgentOutput | null,
): WorldState['player'] {
  if (!inventoryUpdates) return worldState.player
  const inventory = worldState.player.inventory
    .filter(i => !inventoryUpdates.inventory_remove.includes(i))
    .concat(inventoryUpdates.inventory_add)
  return { ...worldState.player, inventory }
}

// ── Main turn runner ─────────────────────────────────────────────────────────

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
  let sceneChanged = false
  let storyTokensOut = 0
  let storyMs = 0
  let sceneTokens = 0

  // ── STEP 1a: Major Event Agent (conditional) ─────────────────────────────
  const shouldPlanMajorEvent =
    !worldState.active_event ||
    worldState.active_event.progress >= 90 ||
    worldState.turn % 5 === 0

  let activeEvent: ActiveEvent | null = worldState.active_event
  let eventQueue = worldState.event_queue

  if (shouldPlanMajorEvent) {
    try {
      onAgentStatus('story', 'thinking', 'arc...')
      const majorOut = await runMajorEventAgent(engine, { worldState })
      activeEvent = majorOut.active_event
      eventQueue = majorOut.event_queue
    } catch (e) {
      console.error('[major event]', e)
    }
  }

  // ── STEP 1b: Minor Event Agent (always, lightweight) ─────────────────────
  let sceneDescription = worldState.scene_description
  try {
    onAgentStatus('story', 'thinking', 'scene...')
    const minorOut = await runMinorEventAgent(engine, { playerInput, worldState, activeEvent })

    sceneChanged = minorOut.scene_changed

    if (minorOut.scene_changed && minorOut.location_hint) {
      sceneDescription = minorOut.location_hint.replace(/_/g, ' ')
      // Update location immediately so narrator and NPC pipeline have it
      dispatch({ type: 'APPLY_UPDATES', updates: { location: minorOut.location_hint } })
    }

    // ── STEP 1c: Narrator Agent (always, streams) ──────────────────────────
    onAgentStatus('story', 'streaming', '0 tok')
    narration = await runNarratorAgent(engine, {
      playerInput,
      worldState,
      activeEvent,
      minorEventDescription: minorOut.interject ? minorOut.description : '',
      onToken: (tok) => {
        storyTokensOut++
        if (storyTokensOut === 1 || storyTokensOut % 10 === 0) {
          onAgentStatus('story', 'streaming', `${storyTokensOut} tok`)
        }
        onStoryToken?.(tok)
      },
    })
    storyMs = Date.now() - turnStart
    onAgentStatus('story', 'done')

    // ── STEP 1d: NPC Pipeline (conditional) ──────────────────────────────
    const npcInteractions: NpcInteractionOutput[] = []

    if (needsNpcPipeline(playerInput, minorOut.npc_needed)) {
      try {
        onAgentStatus('story', 'thinking', 'npc director...')
        const direction = await runNpcDirector(engine, {
          input: playerInput,
          narration,
          worldState,
        })

        if (!direction.suppress) {
          for (const actor of direction.actors) {
            let profile = worldState.npc_registry[actor.name]

            if (actor.is_new || !profile) {
              onAgentStatus('story', 'thinking', `gen ${actor.name}...`)
              profile = await runNpcGenerator(engine, {
                name: actor.name,
                location: worldState.location,
                context: narration,
              })
            }

            onAgentStatus('story', 'thinking', `${actor.name}...`)
            const interaction = await runNpcInteraction(engine, {
              profile,
              input: playerInput,
              narration,
              recentHistory: worldState.history.slice(-2),
            })
            npcInteractions.push(interaction)
          }
        }
      } catch (e) {
        console.error('[npc pipeline]', e)
      }
    }

    // ── STEP 1e: Inventory Agent (conditional) ────────────────────────────
    let inventoryUpdates: InventoryAgentOutput | null = null
    if (needsInventoryPipeline(playerInput)) {
      try {
        onAgentStatus('story', 'thinking', 'inventory...')
        inventoryUpdates = await runInventoryAgent(engine, { input: playerInput, worldState })
      } catch (e) {
        console.error('[inventory]', e)
      }
    }

    // ── STEP 1f: Merge and dispatch ───────────────────────────────────────
    const updatedRegistry = mergeNpcRegistry(worldState.npc_registry, npcInteractions)
    const updatedPlayer = mergePlayerInventory(worldState, inventoryUpdates)

    dispatch({
      type: 'APPLY_UPDATES',
      updates: {
        player: updatedPlayer,
        npc_registry: updatedRegistry,
        active_event: activeEvent,
        event_queue: eventQueue,
        scene_description: sceneDescription,
        turn: worldState.turn + 1,
      },
    })
    dispatch({ type: 'PUSH_HISTORY', role: 'user', content: playerInput })

    // Build plain-text NPC lines for both the log and LLM history
    for (const interaction of npcInteractions) {
      const parts: string[] = []
      if (interaction.behavior) parts.push(interaction.behavior)
      if (interaction.response) parts.push(`${interaction.name}: "${interaction.response}"`)
      if (parts.length) narration += `\n\n${parts.join(' ')}`
    }
    dispatch({ type: 'PUSH_HISTORY', role: 'assistant', content: narration })

  } catch (e) {
    onAgentStatus('story', 'error')
    onError?.(String(e))
  }

  // ── STEP 2: Memory Agent (fire and forget) ──────────────────────────────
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

  // ── STEP 3: Scene Agent (conditional) ───────────────────────────────────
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

  // ── STEP 4: Finalize ─────────────────────────────────────────────────────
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

  return { narration, sceneChanged }
}

export function shouldRegenerateScene(
  prevLocation: string,
  newLocation: string,
  _questFlags: Record<string, boolean | string | number>,
): boolean {
  return prevLocation !== newLocation
}
