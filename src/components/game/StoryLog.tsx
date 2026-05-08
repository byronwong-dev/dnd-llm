import { useEffect, useRef } from 'react'

export interface LogEntry {
  id: string
  type: 'narration' | 'player' | 'system' | 'compaction' | 'streaming'
  text: string
}

interface StoryLogProps {
  entries: LogEntry[]
  streamingText: string
  isStreaming: boolean
}

export default function StoryLog({ entries, streamingText, isStreaming }: StoryLogProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [entries, streamingText])

  return (
    <div className="flex-1 overflow-y-auto px-3 py-2 font-mono text-sm space-y-2 min-h-0">
      {entries.map(entry => {
        switch (entry.type) {
          case 'player':
            return (
              <div key={entry.id} className="text-amber-400">
                <span className="text-amber-600 mr-1">&gt;</span>
                {entry.text}
              </div>
            )
          case 'compaction':
            return (
              <div key={entry.id} className="text-[#555] text-xs italic">
                ✂ {entry.text}
              </div>
            )
          case 'system':
            return (
              <div key={entry.id} className="text-[#666] text-xs">
                {entry.text}
              </div>
            )
          default:
            return (
              <div key={entry.id} className="text-[#c0c0c0] leading-relaxed">
                {entry.text}
              </div>
            )
        }
      })}

      {isStreaming && !streamingText && (
        <div className="text-[#333] text-xs font-mono px-0 py-1">
          <span className="animate-pulse">●●●</span>
        </div>
      )}

      {isStreaming && streamingText && (
        <div className="text-[#c0c0c0] leading-relaxed typewriter-cursor">
          {streamingText}
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  )
}
