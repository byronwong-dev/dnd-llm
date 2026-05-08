import { useState, useCallback } from 'react'

export type AgentStatus = 'idle' | 'thinking' | 'streaming' | 'done' | 'error'

export interface AgentState {
  status: AgentStatus
  detail: string
  lastMs: number
  tokensIn: number
  tokensOut: number
  lastPrompt: string
  lastResponse: string
}

export interface TurnMetric {
  turn: number
  storyTokensIn: number
  storyTokensOut: number
  sceneTokensOut: number
  totalMs: number
  storyMs: number
  compacted: boolean
  contextPct: number
}

export interface CompactionEvent {
  turn: number
  tokensSaved: number
  summary: string
}

const defaultAgent = (): AgentState => ({
  status: 'idle',
  detail: '',
  lastMs: 0,
  tokensIn: 0,
  tokensOut: 0,
  lastPrompt: '',
  lastResponse: '',
})

export function useMetrics() {
  const [agents, setAgents] = useState<Record<'story' | 'scene' | 'memory', AgentState>>({
    story: defaultAgent(),
    scene: defaultAgent(),
    memory: defaultAgent(),
  })
  const [turnHistory, setTurnHistory] = useState<TurnMetric[]>([])
  const [compactionEvents, setCompactionEvents] = useState<CompactionEvent[]>([])
  const [totalApiCalls, setTotalApiCalls] = useState(0)

  const setAgentStatus = useCallback(
    (agent: 'story' | 'scene' | 'memory', status: AgentStatus, detail?: string) => {
      setAgents(prev => ({
        ...prev,
        [agent]: { ...prev[agent], status, detail: detail ?? prev[agent].detail },
      }))
    },
    [],
  )

  const recordTurn = useCallback((metric: TurnMetric) => {
    setTurnHistory(prev => [...prev, metric])
    setTotalApiCalls(prev => prev + 2) // story + scene = 2 calls minimum
    setAgents(prev => ({
      ...prev,
      story: {
        ...prev.story,
        lastMs: metric.storyMs,
        tokensIn: metric.storyTokensIn,
        tokensOut: metric.storyTokensOut,
      },
    }))
  }, [])

  const recordCompaction = useCallback((turn: number, tokensSaved: number, summary: string) => {
    setCompactionEvents(prev => [...prev, { turn, tokensSaved, summary }])
    setTotalApiCalls(prev => prev + 1)
  }, [])

  const totalTokens = turnHistory.reduce(
    (s, t) => s + t.storyTokensIn + t.storyTokensOut + t.sceneTokensOut,
    0,
  )
  const avgMs =
    turnHistory.length > 0
      ? Math.round(turnHistory.reduce((s, t) => s + t.totalMs, 0) / turnHistory.length)
      : 0

  return {
    agents,
    turnHistory,
    compactionEvents,
    totalApiCalls,
    totalTokens,
    avgMs,
    setAgentStatus,
    recordTurn,
    recordCompaction,
  }
}
