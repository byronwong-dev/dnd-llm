interface StatPillsProps {
  totalTokens: number
  totalCalls: number
  avgResponseMs: number
  compactionCount: number
  estimatedCost: number
}

export default function StatPills({
  totalTokens,
  totalCalls,
  avgResponseMs,
  compactionCount,
  estimatedCost,
}: StatPillsProps) {
  const pills = [
    { label: 'tokens',    value: totalTokens > 0 ? totalTokens.toLocaleString() : '—' },
    { label: 'calls',     value: totalCalls > 0 ? String(totalCalls) : '—' },
    { label: 'avg ms',    value: avgResponseMs > 0 ? `${avgResponseMs}` : '—' },
    { label: 'compacted', value: String(compactionCount) },
    { label: 'est. cost', value: estimatedCost > 0 ? `$${estimatedCost.toFixed(4)}` : '$0.00' },
  ]

  return (
    <div className="flex gap-1">
      {pills.map(p => (
        <div
          key={p.label}
          className="flex-1 border border-[#1e1e1e] bg-[#1a1a1a] px-2 py-1.5 text-center min-w-0"
        >
          <div className="text-[8px] font-mono text-[#444] truncate">{p.label}</div>
          <div className="text-[10px] font-mono text-[#888] tabular-nums truncate mt-0.5">{p.value}</div>
        </div>
      ))}
    </div>
  )
}
