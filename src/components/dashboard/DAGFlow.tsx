import type { AgentStatus } from '../../hooks/useMetrics'

interface DAGFlowProps {
  storyStatus: AgentStatus
  sceneStatus: AgentStatus
  memoryStatus: AgentStatus
  storyNote: string
  sceneNote: string
  memoryNote: string
}

interface NodeProps {
  label: string
  role: string
  status: AgentStatus
  color: string
  note: string
  conditional?: boolean
}

function statusDotClass(status: AgentStatus): string {
  switch (status) {
    case 'thinking':  return 'status-dot-thinking'
    case 'streaming': return 'status-dot-streaming'
    case 'done':      return 'status-dot-done'
    case 'error':     return 'status-dot-error'
    default:          return 'status-dot-idle'
  }
}

function DAGNode({ label, role, status, color, note, conditional }: NodeProps) {
  const isActive = status === 'thinking' || status === 'streaming'
  const borderColor = isActive ? color : '#2a2a2a'
  const ringClass = isActive ? 'shadow-[0_0_8px_var(--node-color)]' : ''

  return (
    <div
      className={`relative border ${ringClass} bg-[#111] p-2 min-w-[80px] transition-all duration-300`}
      style={{ borderColor, '--node-color': color } as React.CSSProperties}
    >
      {conditional && (
        <span className="absolute -top-2 left-1 text-[9px] font-mono text-[#555]">?</span>
      )}
      <div className="flex items-center gap-1.5 mb-1">
        <div
          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${statusDotClass(status)}`}
        />
        <span className="text-[10px] font-mono text-[#888] leading-none">{label}</span>
      </div>
      <div className="text-[9px] font-mono" style={{ color: color + '99' }}>{role}</div>
      {note && (
        <div className="mt-1 text-[9px] font-mono text-[#555] truncate max-w-[90px]" title={note}>
          {note}
        </div>
      )}
    </div>
  )
}

function Arrow({ dim }: { dim?: boolean }) {
  return (
    <div className={`flex items-center self-center mx-1 ${dim ? 'opacity-20' : 'opacity-60'}`}>
      <svg width="20" height="10" viewBox="0 0 20 10">
        <line x1="0" y1="5" x2="15" y2="5" stroke="#444" strokeWidth="1"/>
        <polyline points="12,2 16,5 12,8" fill="none" stroke="#444" strokeWidth="1"/>
      </svg>
    </div>
  )
}

export default function DAGFlow({
  storyStatus,
  sceneStatus,
  memoryStatus,
  storyNote,
  sceneNote,
  memoryNote,
}: DAGFlowProps) {
  const memoryActive = memoryStatus !== 'idle'

  return (
    <div className="border border-[#222] bg-[#0e0e0e] p-3 space-y-2">
      <div className="text-[10px] font-mono text-[#555] uppercase tracking-widest">Workflow</div>

      <div className="flex items-start gap-0.5 overflow-x-auto pb-1">
        <DAGNode
          label="Story"
          role="Game Master"
          status={storyStatus}
          color="#22c55e"
          note={storyNote}
        />
        <Arrow />
        <DAGNode
          label="Scene"
          role="Map Gen"
          status={sceneStatus}
          color="#f59e0b"
          note={sceneNote}
        />
        <Arrow dim={!memoryActive} />
        <DAGNode
          label="Memory"
          role="Compaction"
          status={memoryStatus}
          color="#3b82f6"
          note={memoryNote}
          conditional
        />
      </div>
    </div>
  )
}
