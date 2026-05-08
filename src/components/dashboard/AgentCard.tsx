import { useState } from 'react'
import type { AgentState, AgentStatus } from '../../hooks/useMetrics'

interface AgentCardProps {
  name: string
  role: string
  agentKey: 'story' | 'scene' | 'memory'
  state: AgentState
  accentColor: string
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

function statusDotClass(s: AgentStatus): string {
  switch (s) {
    case 'thinking':  return 'status-dot-thinking'
    case 'streaming': return 'status-dot-streaming'
    case 'done':      return 'status-dot-done'
    case 'error':     return 'status-dot-error'
    default:          return 'status-dot-idle'
  }
}

export default function AgentCard({ name, role, state, accentColor }: AgentCardProps) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div
      className="border border-[#222] bg-[#1a1a1a] flex-1 min-w-0"
      style={{ borderLeftColor: accentColor, borderLeftWidth: 3 }}
    >
      <div className="p-2 space-y-1.5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono text-[#ccc]">{name}</div>
            <div className="text-[9px] font-mono text-[#555]">{role}</div>
          </div>
          <div className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-full ${statusDotClass(state.status)}`} />
            <span className="text-[9px] font-mono text-[#666]">{statusLabel(state.status)}</span>
          </div>
        </div>

        {/* Stats */}
        <div className="flex gap-3 text-[9px] font-mono text-[#555]">
          {state.lastMs > 0 && <span>{state.lastMs}ms</span>}
          {state.tokensIn > 0 && <span className="text-[#444]">{state.tokensIn}↑</span>}
          {state.tokensOut > 0 && <span className="text-[#444]">{state.tokensOut}↓</span>}
        </div>

        {/* Detail / note */}
        {state.detail && (
          <div className="text-[9px] font-mono text-[#555] truncate">{state.detail}</div>
        )}

        {/* Expand toggle */}
        {(state.lastPrompt || state.lastResponse) && (
          <button
            onClick={() => setExpanded(e => !e)}
            className="text-[9px] font-mono text-[#444] hover:text-[#777] transition-colors"
          >
            {expanded ? '▲ hide log' : '▼ show log'}
          </button>
        )}
      </div>

      {/* Expanded log */}
      {expanded && (
        <div className="border-t border-[#222] p-2 space-y-2 max-h-40 overflow-y-auto">
          {state.lastPrompt && (
            <div>
              <div className="text-[8px] font-mono text-[#444] mb-0.5">PROMPT</div>
              <pre className="text-[8px] font-mono text-[#555] whitespace-pre-wrap break-all">
                {state.lastPrompt}
              </pre>
            </div>
          )}
          {state.lastResponse && (
            <div>
              <div className="text-[8px] font-mono text-[#444] mb-0.5">RESPONSE</div>
              <pre className="text-[8px] font-mono text-[#555] whitespace-pre-wrap break-all">
                {state.lastResponse}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
