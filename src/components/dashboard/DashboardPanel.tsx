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
  return (
    <div className="flex flex-col h-full bg-[#111] overflow-y-auto gap-2 p-2">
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

      {/* Agent Cards */}
      <div className="flex gap-1.5">
        <AgentCard
          name="Story"
          role="Game Master"
          agentKey="story"
          state={agents.story}
          accentColor="#22c55e"
        />
        <AgentCard
          name="Scene"
          role="Map Gen"
          agentKey="scene"
          state={agents.scene}
          accentColor="#f59e0b"
        />
        <AgentCard
          name="Memory"
          role="Compaction"
          agentKey="memory"
          state={agents.memory}
          accentColor="#3b82f6"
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
        totalTurns={currentTurn}
        totalApiCalls={totalApiCalls}
        avgMs={avgMs}
        compactions={compactionEvents.length}
      />
    </div>
  )
}
