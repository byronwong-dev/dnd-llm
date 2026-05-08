interface StatPillsProps {
  totalTokens: number
  totalTurns: number
  totalApiCalls: number
  avgMs: number
  compactions: number
}

export default function StatPills({
  totalTokens,
  totalTurns,
  totalApiCalls,
  avgMs,
  compactions,
}: StatPillsProps) {
  const pills = [
    { label: 'tokens', value: totalTokens.toLocaleString(), color: '#22c55e' },
    { label: 'turns', value: String(totalTurns), color: '#aaa' },
    { label: 'calls', value: String(totalApiCalls), color: '#f59e0b' },
    { label: 'avg ms', value: avgMs > 0 ? `${avgMs}` : '—', color: '#aaa' },
    { label: 'compacted', value: String(compactions), color: '#3b82f6' },
  ]

  return (
    <div className="flex flex-wrap gap-1.5">
      {pills.map(p => (
        <div
          key={p.label}
          className="border border-[#222] bg-[#111] px-2 py-0.5 text-[9px] font-mono"
        >
          <span style={{ color: p.color }}>{p.value}</span>
          <span className="text-[#444] ml-1">{p.label}</span>
        </div>
      ))}
    </div>
  )
}
