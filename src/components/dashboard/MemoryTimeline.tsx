import type { TurnMetric, CompactionEvent } from '../../hooks/useMetrics'

interface MemoryTimelineProps {
  turns: TurnMetric[]
  compactions: CompactionEvent[]
  currentTurn: number
}

export default function MemoryTimeline({ turns, compactions, currentTurn }: MemoryTimelineProps) {
  const compactionTurns = new Set(compactions.map(c => c.turn))

  return (
    <div className="border border-[#222] bg-[#0e0e0e] p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-mono text-[#555] uppercase tracking-widest">Memory Timeline</span>
        <span className="text-[10px] font-mono text-[#444]">{compactions.length} compaction{compactions.length !== 1 ? 's' : ''}</span>
      </div>

      {turns.length === 0 ? (
        <div className="text-[10px] font-mono text-[#333] italic">no turns yet</div>
      ) : (
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {turns.map((t, i) => {
            const isCompaction = compactionTurns.has(t.turn)
            const isCurrent = t.turn === currentTurn
            const compaction = compactions.find(c => c.turn === t.turn)

            return (
              <div key={i} className="flex items-center gap-1 flex-shrink-0 group relative">
                {/* Node */}
                <div
                  className={`
                    flex items-center justify-center text-[9px] font-mono w-6 h-6 border
                    ${isCompaction ? 'border-blue-800 text-blue-600 bg-blue-950' : 'border-[#2a2a2a] text-[#555] bg-[#111]'}
                    ${isCurrent ? 'border-green-700 text-green-500' : ''}
                  `}
                  title={
                    isCompaction
                      ? `T${t.turn} — compacted, saved ~${compaction?.tokensSaved ?? 0} tokens`
                      : `T${t.turn} — ctx ${t.contextPct}%`
                  }
                >
                  {isCompaction ? '✂' : t.turn}
                </div>

                {/* Connector */}
                {i < turns.length - 1 && (
                  <div className="w-2 h-px bg-[#222] flex-shrink-0" />
                )}

                {/* Tooltip on hover */}
                <div className="absolute bottom-8 left-0 hidden group-hover:block z-10 bg-[#1a1a1a] border border-[#333] px-2 py-1 text-[9px] font-mono text-[#888] whitespace-nowrap">
                  T{t.turn} · {t.totalMs}ms · ctx {t.contextPct}%
                  {isCompaction && ` · ✂ ${compaction?.tokensSaved ?? 0} tok freed`}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
