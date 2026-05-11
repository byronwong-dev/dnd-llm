import { useEffect, useRef } from 'react'
import type { TurnMetric, CompactionEvent } from '../../hooks/useMetrics'

interface MemoryTimelineProps {
  turns: TurnMetric[]
  compactions: CompactionEvent[]
  currentTurn: number
}

export default function MemoryTimeline({ turns, compactions, currentTurn }: MemoryTimelineProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const compactionTurns = new Set(compactions.map(c => c.turn))

  // Auto-scroll right when a new turn is added
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth
    }
  }, [turns.length])

  function dotColor(t: TurnMetric): string {
    if (compactionTurns.has(t.turn)) return 'bg-blue-600 border-blue-800'
    if (t.sceneTokensOut > 0) return 'bg-amber-600 border-amber-800'
    return t.turn === currentTurn ? 'bg-green-600 border-green-800' : 'bg-[#333] border-[#444]'
  }

  function tooltipText(t: TurnMetric): string {
    const total = t.storyTokensIn + t.storyTokensOut + t.sceneTokensOut
    const comp = compactions.find(c => c.turn === t.turn)
    const parts = [`T${t.turn}`, `${total} tok`, `${t.totalMs}ms`]
    if (comp) parts.push(`✂ −${comp.tokensSaved}`)
    return parts.join(' · ')
  }

  return (
    <div className="border border-[#222] bg-[#0e0e0e] p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-mono text-[#555] uppercase tracking-widest">Timeline</span>
        <span className="text-[10px] font-mono text-[#444]">
          {compactions.length > 0 && `${compactions.length}✂ `}
          {turns.length} turns
        </span>
      </div>

      {turns.length === 0 ? (
        <div className="text-[10px] font-mono text-[#333] italic">no turns yet</div>
      ) : (
        <div ref={scrollRef} className="flex items-center overflow-x-auto pb-1 gap-0">
          {/* Connecting rail behind nodes */}
          <div className="flex items-center min-w-max">
            {turns.map((t, i) => {
              const isCompaction = compactionTurns.has(t.turn)
              const isSceneRegen = !isCompaction && t.sceneTokensOut > 0

              return (
                <div key={t.turn} className="flex items-center">
                  {/* Connector line (skip before first node) */}
                  {i > 0 && <div className="w-3 h-px bg-[#222] shrink-0" />}

                  {/* Node */}
                  <div className="relative group shrink-0">
                    <div
                      className={`w-3 h-3 rounded-full border ${dotColor(t)} flex items-center justify-center`}
                    >
                      {isCompaction && (
                        <span className="text-[5px] text-blue-300 leading-none">✂</span>
                      )}
                    </div>

                    {/* Turn number below */}
                    <div className="text-[8px] font-mono text-center mt-0.5 leading-none">
                      <span className={isCompaction ? 'text-blue-700' : isSceneRegen ? 'text-amber-700' : 'text-[#333]'}>
                        {t.turn}
                      </span>
                    </div>

                    {/* Hover tooltip */}
                    <div className="absolute bottom-7 left-1/2 -translate-x-1/2 hidden group-hover:block z-20 bg-[#1a1a1a] border border-[#333] px-2 py-1 text-[9px] font-mono text-[#888] whitespace-nowrap pointer-events-none">
                      {tooltipText(t)}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex gap-3 text-[8px] font-mono text-[#333]">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-[#333] border border-[#444] inline-block" />
          normal
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-amber-600 border border-amber-800 inline-block" />
          scene
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-blue-600 border border-blue-800 inline-block" />
          compacted
        </span>
      </div>
    </div>
  )
}
