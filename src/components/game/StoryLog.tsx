import { useEffect, useRef, useState } from 'react'

export interface LogEntry {
  id: string
  type: 'narration' | 'player' | 'system' | 'compaction'
  text: string
}

interface StoryLogProps {
  entries: LogEntry[]
  streamingText: string
  isStreaming: boolean
}

const MAX_ENTRIES = 20

export default function StoryLog({ entries, streamingText, isStreaming }: StoryLogProps) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const seenIdsRef = useRef<Set<string>>(new Set())
  const timersRef = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map())
  const [typedLengths, setTypedLengths] = useState<Record<string, number>>({})

  // Track whether the previous render was streaming so we can skip re-animation
  const prevStreamingRef = useRef(false)
  const wasStreaming = prevStreamingRef.current
  prevStreamingRef.current = isStreaming

  const visible = entries.slice(-MAX_ENTRIES)

  // Auto-scroll on new content
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [entries.length, streamingText])

  // Typewriter animation for new narration entries
  useEffect(() => {
    const unseen = visible.filter(
      e => e.type === 'narration' && !seenIdsRef.current.has(e.id)
    )

    unseen.forEach(entry => {
      seenIdsRef.current.add(entry.id)

      if (wasStreaming) {
        // Already shown via token streaming — display at full length immediately
        setTypedLengths(prev => ({ ...prev, [entry.id]: entry.text.length }))
        return
      }

      // Animate character by character for non-streamed entries (e.g. history load)
      let i = 0
      const timer = setInterval(() => {
        i++
        setTypedLengths(prev => ({ ...prev, [entry.id]: i }))
        if (i >= entry.text.length) {
          clearInterval(timer)
          timersRef.current.delete(entry.id)
        }
      }, 18)
      timersRef.current.set(entry.id, timer)
    })
    // wasStreaming is intentionally captured from the render-time closure
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries])

  // Clear all timers on unmount
  useEffect(() => () => { timersRef.current.forEach(clearInterval) }, [])

  function entryOpacity(index: number) {
    return Math.max(0.2, 1 - (visible.length - 1 - index) * 0.04)
  }

  return (
    <div className="flex-1 overflow-y-auto px-3 py-2 font-mono text-sm space-y-2 min-h-0">
      {visible.map((entry, index) => {
        const style = { opacity: entryOpacity(index) }

        if (entry.type === 'player') {
          return (
            <div key={entry.id} style={style} className="text-[#ffaa00]">
              <span className="text-[#aa6600] mr-1">&gt;</span>
              {entry.text}
            </div>
          )
        }

        if (entry.type === 'compaction' || entry.type === 'system') {
          return (
            <div key={entry.id} style={style} className="text-[#444] text-xs italic">
              {entry.type === 'compaction' && <span className="mr-1">✂</span>}
              {entry.text}
            </div>
          )
        }

        // narration — show with typewriter progress
        const chars = typedLengths[entry.id]
        const isTyping = chars !== undefined && chars < entry.text.length
        const displayText = isTyping ? entry.text.slice(0, chars) : entry.text

        return (
          <div key={entry.id} style={style} className="text-[#c0c0c0] leading-relaxed">
            {displayText}
            {isTyping && <span className="ml-px text-green-600 animate-pulse">▌</span>}
          </div>
        )
      })}

      {/* Live streaming output */}
      {isStreaming && !streamingText && (
        <div className="text-[#333] text-xs">
          <span className="animate-pulse">●●●</span>
        </div>
      )}
      {isStreaming && streamingText && (
        <div className="text-[#c0c0c0] leading-relaxed">
          {streamingText}
          <span className="ml-px text-green-600 animate-pulse">▌</span>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  )
}
