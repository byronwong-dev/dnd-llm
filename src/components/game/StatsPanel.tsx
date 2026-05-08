import type { Player } from '../../lib/worldState'

interface StatsPanelProps {
  player: Player
}

const STAT_COLORS: Record<string, string> = {
  hp: 'text-red-400',
  gold: 'text-yellow-400',
  stamina: 'text-cyan-400',
  mana: 'text-cyan-400',
  soul: 'text-purple-400',
  spirit: 'text-purple-400',
  reputation: 'text-green-400',
  xp: 'text-green-400',
}

function statColor(key: string): string {
  return STAT_COLORS[key.toLowerCase()] ?? 'text-slate-400'
}

export default function StatsPanel({ player }: StatsPanelProps) {
  const extraEntries = Object.entries(player.extra_stats ?? {})

  return (
    <div className="w-36 shrink-0 border-l border-[#1a1a1a] bg-[#0a0a0a] overflow-y-auto p-2 font-mono text-[10px] space-y-0.5">
      <div className="text-[#333] uppercase tracking-widest mb-2 text-[9px]">Stats</div>

      <div className="flex justify-between">
        <span className="text-[#444]">hp</span>
        <span className={statColor('hp')}>{player.hp}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-[#444]">gold</span>
        <span className={statColor('gold')}>{player.gold}</span>
      </div>

      {extraEntries.map(([key, val]) => (
        <div key={key} className="flex justify-between">
          <span className="text-[#444] truncate mr-1">{key}</span>
          <span className={statColor(key)}>{val}</span>
        </div>
      ))}

      {player.inventory.length > 0 && (
        <>
          <div className="text-[#333] uppercase tracking-widest mt-3 mb-1 text-[9px]">Inventory</div>
          {player.inventory.map((item, i) => (
            <div key={i} className="text-[#555] truncate">• {item}</div>
          ))}
        </>
      )}
    </div>
  )
}
