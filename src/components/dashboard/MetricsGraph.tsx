import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import type { TurnMetric } from '../../hooks/useMetrics'

interface MetricsGraphProps {
  turns: TurnMetric[]
  compactions: { turn: number }[]
  contextSize: number
}

interface TooltipPayload {
  name: string
  value: number
  color: string
}

interface CustomTooltipProps {
  active?: boolean
  label?: number
  payload?: TooltipPayload[]
}

function CustomTooltip({ active, label, payload }: CustomTooltipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#111] border border-[#333] px-2 py-1.5 text-[9px] font-mono space-y-0.5">
      <div className="text-[#555] mb-1">Turn {label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color }}>
          {p.name}: {p.value.toLocaleString()}
        </div>
      ))}
    </div>
  )
}

export default function MetricsGraph({ turns, contextSize }: MetricsGraphProps) {
  if (turns.length === 0) {
    return (
      <div className="border border-[#222] bg-[#0e0e0e] p-3">
        <div className="text-[10px] font-mono text-[#555] uppercase tracking-widest mb-2">Metrics</div>
        <div className="h-24 flex items-center justify-center text-[10px] font-mono text-[#333] italic">
          no data yet
        </div>
      </div>
    )
  }

  let runningTotal = 0
  const data = turns.map(t => {
    const storyTotal = t.storyTokensIn + t.storyTokensOut
    const sceneTotal = t.sceneTokensOut
    runningTotal += storyTotal + sceneTotal
    return {
      turn: t.turn,
      story: storyTotal,
      scene: sceneTotal,
      total: runningTotal,
    }
  })

  const latest = turns[turns.length - 1]
  const ctxPct = latest.contextPct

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
            width={40}
          />
          <Tooltip content={<CustomTooltip />} />
          <Line
            type="monotone"
            dataKey="story"
            stroke="#55ff55"
            strokeWidth={1.5}
            dot={false}
            name="story"
            isAnimationActive
          />
          <Line
            type="monotone"
            dataKey="scene"
            stroke="#ffaa00"
            strokeWidth={1.5}
            dot={false}
            name="scene"
            isAnimationActive
          />
          <Line
            type="monotone"
            dataKey="total"
            stroke="#888"
            strokeWidth={1}
            dot={false}
            name="cumulative"
            strokeDasharray="3 3"
            isAnimationActive
          />
        </LineChart>
      </ResponsiveContainer>

      {/* Context window fill bar */}
      {contextSize > 0 && (
        <div className="space-y-0.5">
          <div className="flex justify-between text-[9px] font-mono text-[#444]">
            <span>ctx window</span>
            <span className={ctxPct >= 70 ? 'text-red-700' : ''}>{ctxPct}%</span>
          </div>
          <div className="w-full h-0.5 bg-[#1a1a1a]">
            <div
              className="h-full transition-all duration-500"
              style={{
                width: `${Math.min(100, ctxPct)}%`,
                background: ctxPct >= 70 ? '#ef4444' : '#22c55e',
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
