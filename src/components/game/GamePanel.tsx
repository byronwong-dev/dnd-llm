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
  onSubmit: (input: string) => void
}

export default function GamePanel({
  state,
  logEntries,
  streamingText,
  isStreaming,
  isEngineReady,
  onSubmit,
}: GamePanelProps) {
  return (
    <div className="relative flex flex-col h-full border-r border-[#222] bg-[#0d0d0d] crt-overlay overflow-hidden">
      {/* Top — map (30%) */}
      <div className="h-[30%] min-h-0 flex-shrink-0 p-2">
        <ANSIMap
          sceneMap={state.scene_map}
          palette={state.scene_palette}
          asciiArt={state.ascii_art}
          atmosphere={state.atmosphere}
        />
      </div>

      {/* Header bar */}
      <div className="flex items-center justify-between px-3 py-1 border-t border-b border-[#1a1a1a] bg-[#0a0a0a] text-[10px] font-mono text-[#555]">
        <span>{state.location.replace(/_/g, ' ').toUpperCase()}</span>
        <span>T{state.turn}</span>
      </div>

      {/* Middle — story log + stats panel */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <StoryLog
          entries={logEntries}
          streamingText={streamingText}
          isStreaming={isStreaming}
        />
        <StatsPanel player={state.player} />
      </div>

      {/* Bottom — input (20%) */}
      <PlayerInput
        quickActions={state.quick_actions}
        disabled={isStreaming || !isEngineReady}
        onSubmit={onSubmit}
      />
    </div>
  )
}
