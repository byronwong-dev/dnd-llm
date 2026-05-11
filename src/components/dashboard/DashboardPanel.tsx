import { useEffect, useState } from 'react'
import EnginePanel from './EnginePanel'
import DAGFlow from './DAGFlow'
import AgentCard from './AgentCard'
import MemoryTimeline from './MemoryTimeline'
import MetricsGraph from './MetricsGraph'
import StatPills from './StatPills'
import type { EngineInfo } from '../../hooks/useEngine'
import type { AgentState, TurnMetric, CompactionEvent } from '../../hooks/useMetrics'

interface DashboardPanelProps {
  engineInfo: EngineInfo
  onSelectModel: (id: string) => void
  onLoadModel: () => void
  onDeleteModel: (id: string) => void
  agents: Record<'story' | 'scene' | 'memory', AgentState>
  turnHistory: TurnMetric[]
  compactionEvents: CompactionEvent[]
  totalApiCalls: number
  totalTokens: number
  avgMs: number
  currentTurn: number
}

export default function DashboardPanel({
  engineInfo,
  onSelectModel,
  onLoadModel,
  onDeleteModel,
  agents,
  turnHistory,
  compactionEvents,
  totalApiCalls,
  totalTokens,
  avgMs,
  currentTurn,
}: DashboardPanelProps) {
  const [memoryFlashing, setMemoryFlashing] = useState(false)

  // Flash the Memory card when compaction fires
  useEffect(() => {
    function onCompacted() {
      setMemoryFlashing(true)
      setTimeout(() => setMemoryFlashing(false), 900)
    }
    window.addEventListener('memory:compacted', onCompacted)
    return () => window.removeEventListener('memory:compacted', onCompacted)
  }, [])

  const estimatedCost = totalTokens * 0.000003

  return (
    <div className="flex flex-col h-full bg-[#0d0d0d] overflow-y-auto gap-2 p-2">
      {/* Engine */}
      <EnginePanel
        info={engineInfo}
        onSelectModel={onSelectModel}
        onLoad={onLoadModel}
        onDeleteModel={onDeleteModel}
      />

      {/* Workflow DAG */}
      <DAGFlow
        storyStatus={agents.story.status}
        sceneStatus={agents.scene.status}
        memoryStatus={agents.memory.status}
        storyNote={agents.story.detail}
        sceneNote={agents.scene.detail}
        memoryNote={agents.memory.detail}
      />

      {/* Agent Cards — spec accent colors: Story=#55ff55, Scene=#ffaa00, Memory=#5555ff */}
      <div className="flex gap-1.5">
        <AgentCard
          name="Story"
          role="Game Master"
          agentKey="story"
          state={agents.story}
          accentColor="#55ff55"
        />
        <AgentCard
          name="Scene"
          role="Map Gen"
          agentKey="scene"
          state={agents.scene}
          accentColor="#ffaa00"
        />
        <AgentCard
          name="Memory"
          role="Compaction"
          agentKey="memory"
          state={agents.memory}
          accentColor="#5555ff"
          flashing={memoryFlashing}
        />
      </div>

      {/* Memory Timeline */}
      <MemoryTimeline
        turns={turnHistory}
        compactions={compactionEvents}
        currentTurn={currentTurn}
      />

      {/* Metrics Graph */}
      <MetricsGraph
        turns={turnHistory}
        compactions={compactionEvents}
        contextSize={engineInfo.contextSize}
      />

      {/* Stat Pills */}
      <StatPills
        totalTokens={totalTokens}
        totalCalls={totalApiCalls}
        avgResponseMs={avgMs}
        compactionCount={compactionEvents.length}
        estimatedCost={estimatedCost}
      />
    </div>
  )
}
