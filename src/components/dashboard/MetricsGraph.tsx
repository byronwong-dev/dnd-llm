import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import type { TurnMetric, CompactionEvent } from '../../hooks/useMetrics'

interface MetricsGraphProps {
  turns: TurnMetric[]
  compactions: CompactionEvent[]
  contextSize: number
}

export default function MetricsGraph({ turns, compactions, contextSize }: MetricsGraphProps) {
  const compactionTurns = new Set(compactions.map(c => c.turn))
  const threshold70 = Math.floor(contextSize * 0.70)

  const data = turns.map(t => ({
    turn: t.turn,
    storyIn: t.storyTokensIn,
    storyOut: t.storyTokensOut,
    sceneOut: t.sceneTokensOut,
    contextPct: t.contextPct,
    compacted: compactionTurns.has(t.turn),
  }))

  if (data.length === 0) {
    return (
      <div className="border border-[#222] bg-[#0e0e0e] p-3">
        <div className="text-[10px] font-mono text-[#555] uppercase tracking-widest mb-2">Metrics</div>
        <div className="text-[10px] font-mono text-[#333] italic h-24 flex items-center justify-center">
          no data yet
        </div>
      </div>
    )
  }

  return (
    <div className="border border-[#222] bg-[#0e0e0e] p-3 space-y-2">
      <div className="text-[10px] font-mono text-[#555] uppercase tracking-widest">Metrics</div>

      <ResponsiveContainer width="100%" height={100}>
        <LineChart data={data} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
          <XAxis
            dataKey="turn"
            tick={{ fill: '#444', fontSize: 9, fontFamily: 'monospace' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#444', fontSize: 9, fontFamily: 'monospace' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{ background: '#111', border: '1px solid #333', fontSize: 9, fontFamily: 'monospace' }}
            labelStyle={{ color: '#666' }}
            itemStyle={{ color: '#888' }}
          />
          <ReferenceLine
            y={threshold70}
            stroke="#1e3a1a"
            strokeDasharray="3 3"
            label={{ value: '70%', fill: '#2a4a2a', fontSize: 8, fontFamily: 'monospace' }}
          />
          <Line type="monotone" dataKey="storyIn" stroke="#22c55e" strokeWidth={1} dot={false} name="story in" />
          <Line type="monotone" dataKey="storyOut" stroke="#16a34a" strokeWidth={1} dot={false} name="story out" />
          <Line type="monotone" dataKey="sceneOut" stroke="#f59e0b" strokeWidth={1} dot={false} name="scene out" />
        </LineChart>
      </ResponsiveContainer>

      {/* Context fill bar */}
      {turns.length > 0 && (
        <div className="space-y-0.5">
          <div className="flex justify-between text-[9px] font-mono text-[#555]">
            <span>context window</span>
            <span className={turns[turns.length - 1].contextPct >= 70 ? 'text-red-700' : 'text-[#555]'}>
              {turns[turns.length - 1].contextPct}%
            </span>
          </div>
          <div className="w-full h-1 bg-[#1a1a1a]">
            <div
              className="h-full transition-all duration-500"
              style={{
                width: `${Math.min(100, turns[turns.length - 1].contextPct)}%`,
                background: turns[turns.length - 1].contextPct >= 70 ? '#ef4444' : '#22c55e',
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
