import { useState } from 'react'
import type { AgentState, AgentStatus } from '../../hooks/useMetrics'

interface AgentCardProps {
  name: string
  role: string
  agentKey: 'story' | 'scene' | 'memory'
  state: AgentState
  accentColor: string
  flashing?: boolean
}

function statusDotClass(s: AgentStatus): string {
  switch (s) {
    case 'thinking':  return 'status-dot-thinking'
    case 'streaming': return 'status-dot-streaming'
    case 'done':      return 'status-dot-done'
    case 'error':     return 'status-dot-error'
    default:          return 'status-dot-idle'
  }
}

function statusLabel(s: AgentStatus): string {
  switch (s) {
    case 'thinking':  return 'thinking'
    case 'streaming': return 'streaming'
    case 'done':      return 'done'
    case 'error':     return 'error'
    default:          return 'idle'
  }
}

export default function AgentCard({ name, role, state, accentColor, flashing }: AgentCardProps) {
  const [expanded, setExpanded] = useState(false)

  const isStreaming = state.status === 'streaming'

  return (
    <div
      className={`border border-[#222] bg-[#111] flex-1 min-w-0 transition-all duration-200 ${flashing ? 'flash-blue' : ''}`}
      style={{ borderLeftColor: accentColor, borderLeftWidth: 3 }}
    >
      <div className="p-2 space-y-1">
        {/* Header row */}
        <div className="flex items-center justify-between gap-1">
          <div className="min-w-0">
            <div className="text-[11px] font-mono text-[#ccc] truncate">{name}</div>
            <div className="text-[9px] font-mono text-[#555] truncate">{role}</div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <div className={`w-2 h-2 rounded-full ${statusDotClass(state.status)}`} />
            <span className="text-[9px] font-mono text-[#555]">{statusLabel(state.status)}</span>
          </div>
        </div>

        {/* Token counter row */}
        <div className="flex gap-2 text-[9px] font-mono">
          {state.lastMs > 0 && (
            <span className="text-[#444]">{state.lastMs}ms</span>
          )}
          {isStreaming && state.detail ? (
            <span className="text-green-600 tabular-nums">{state.detail} ↑</span>
          ) : (
            <>
              {state.tokensIn > 0 && (
                <span className="text-[#444] tabular-nums">{state.tokensIn}↑</span>
              )}
              {state.tokensOut > 0 && (
                <span className="text-[#444] tabular-nums">{state.tokensOut}↓</span>
              )}
            </>
          )}
        </div>

        {/* Detail / note (non-streaming) */}
        {!isStreaming && state.detail && (
          <div className="text-[9px] font-mono text-[#444] truncate">{state.detail}</div>
        )}

        {/* Expand toggle */}
        {(state.lastPrompt || state.lastResponse) && (
          <button
            onClick={() => setExpanded(e => !e)}
            className="text-[9px] font-mono text-[#383838] hover:text-[#666] transition-colors"
          >
            {expanded ? '▲ hide' : '▼ log'}
          </button>
        )}
      </div>

      {/* Expanded prompt / response log */}
      {expanded && (
        <div className="border-t border-[#1a1a1a] p-2 space-y-2 max-h-36 overflow-y-auto">
          {state.lastPrompt && (
            <div>
              <div className="text-[8px] font-mono text-[#383838] mb-0.5">PROMPT</div>
              <pre className="text-[8px] font-mono text-[#484848] whitespace-pre-wrap break-all">
                {state.lastPrompt}
              </pre>
            </div>
          )}
          {state.lastResponse && (
            <div>
              <div className="text-[8px] font-mono text-[#383838] mb-0.5">RESPONSE</div>
              <pre className="text-[8px] font-mono text-[#484848] whitespace-pre-wrap break-all">
                {state.lastResponse}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
