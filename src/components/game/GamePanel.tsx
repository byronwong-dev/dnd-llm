import ANSIMap from './ANSIMap'
import StoryLog from './StoryLog'
import StatsPanel from './StatsPanel'
import PlayerInput from './PlayerInput'
import type { LogEntry } from './StoryLog'
import type { WorldState } from '../../lib/worldState'

interface GamePanelProps {
  state: WorldState
  logEntries: LogEntry[]
  streamingText: string
  isStreaming: boolean
  isEngineReady: boolean
  agentActivity: string
  onSubmit: (input: string) => void
}

export default function GamePanel({
  state,
  logEntries,
  streamingText,
  isStreaming,
  isEngineReady,
  agentActivity,
  onSubmit,
}: GamePanelProps) {
  return (
    <div className="relative flex flex-col h-full border-r border-[#1a1a1a] bg-[#0d0d0d] overflow-hidden">
      {/* Top — ASCII map (30%) */}
      <div className="h-[30%] min-h-0 shrink-0 p-2">
        <ANSIMap
          sceneMap={state.scene_map}
          palette={state.scene_palette}
          asciiArt={state.ascii_art}
          atmosphere={state.atmosphere}
        />
      </div>

      {/* Location / turn header */}
      <div className="flex items-center justify-between px-3 py-1 border-t border-b border-[#111] bg-[#0a0a0a] text-[10px] font-mono text-[#444] shrink-0">
        <span>{state.location.replace(/_/g, ' ').toUpperCase()}</span>
        <span>T{state.turn}</span>
      </div>

      {/* Middle — story log + stats */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <StoryLog
          entries={logEntries}
          streamingText={streamingText}
          isStreaming={isStreaming}
        />
        <StatsPanel player={state.player} />
      </div>

      {/* Bottom — player input */}
      <PlayerInput
        disabled={isStreaming || !isEngineReady}
        agentActivity={agentActivity}
        onSubmit={onSubmit}
      />

      {/* Engine-not-ready overlay hint */}
      {!isEngineReady && (
        <div className="absolute bottom-[3.5rem] left-0 right-0 flex justify-center pointer-events-none">
          <div className="bg-[#0a0a0a] border border-[#1a1a1a] px-3 py-1 font-mono text-[10px] text-[#333]">
            load a model in the dashboard →
          </div>
        </div>
      )}
    </div>
  )
}
