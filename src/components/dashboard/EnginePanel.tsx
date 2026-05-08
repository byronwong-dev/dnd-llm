import { MODEL_OPTIONS } from '../../lib/webllm'
import type { EngineInfo } from '../../hooks/useEngine'

interface EnginePanelProps {
  info: EngineInfo
  onSelectModel: (id: string) => void
  onLoad: () => void
  onDeleteModel: (id: string) => void
}

export default function EnginePanel({ info, onSelectModel, onLoad, onDeleteModel }: EnginePanelProps) {
  const currentModel = MODEL_OPTIONS.find(m => m.id === info.selectedModelId)
  const selectedIsCached = info.cacheStatus[info.selectedModelId] ?? false

  return (
    <div className="border border-[#222] bg-[#0e0e0e] p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-mono text-[#555] uppercase tracking-widest">Engine</span>
        {info.phase === 'ready' && (
          <span className="text-[10px] font-mono text-green-600">● ready</span>
        )}
        {info.phase === 'loading' && (
          <span className="text-[10px] font-mono text-yellow-600 animate-pulse">● loading</span>
        )}
        {info.phase === 'error' && (
          <span className="text-[10px] font-mono text-red-600">● error</span>
        )}
      </div>

      {/* Model picker */}
      <div className="relative">
        {info.phase === 'idle' && (
          <div className="absolute inset-0 animate-ping border border-green-700 opacity-90 pointer-events-none" />
        )}
      <div className="flex gap-2 items-center">
        <select
          value={info.selectedModelId}
          onChange={e => onSelectModel(e.target.value)}
          disabled={info.phase === 'loading'}
          className="flex-1 bg-[#111] border border-[#2a2a2a] text-[#aaa] text-xs font-mono px-2 py-1 disabled:opacity-50"
        >
          {MODEL_OPTIONS.map(m => {
            const cached = info.cacheStatus[m.id] ?? false
            return (
              <option key={m.id} value={m.id}>
                {m.label} — {cached ? '✓ cached' : m.sizeHint} ({m.contextSize.toLocaleString()} ctx)
              </option>
            )
          })}
        </select>

        {info.phase !== 'loading' && info.phase !== 'ready' && (
          <button
            onClick={onLoad}
            className="px-3 py-1 text-xs font-mono border border-[#333] text-[#888] hover:border-[#555] hover:text-[#ccc] transition-colors whitespace-nowrap"
          >
            Load
          </button>
        )}
        {info.phase === 'ready' && (
          <button
            onClick={onLoad}
            className="px-3 py-1 text-xs font-mono border border-[#2a2a2a] text-[#444] hover:border-[#444] hover:text-[#777] transition-colors whitespace-nowrap"
          >
            Reload
          </button>
        )}
      </div>
      </div>

      {/* Delete cache button */}
      {selectedIsCached && info.phase !== 'loading' && (
        <button
          onClick={() => onDeleteModel(info.selectedModelId)}
          className="text-[10px] font-mono text-[#444] hover:text-red-600 transition-colors"
        >
          × delete cached model
        </button>
      )}

      {/* Progress bar */}
      {info.phase === 'loading' && (
        <div className="space-y-1">
          <div className="w-full h-1.5 bg-[#1a1a1a]">
            <div
              className="h-full bg-green-800 transition-all duration-300"
              style={{ width: `${Math.round(info.progress * 100)}%` }}
            />
          </div>
          <div className="text-[10px] font-mono text-[#555] truncate">{info.progressText}</div>
        </div>
      )}

      {/* Stats when ready */}
      {info.phase === 'ready' && (
        <div className="flex gap-4 text-[10px] font-mono text-[#555]">
          {info.tokensPerSecond > 0 && (
            <span className="text-green-700">{info.tokensPerSecond.toFixed(1)} tok/s</span>
          )}
          {info.gpuMemoryMB > 0 && (
            <span>{(info.gpuMemoryMB / 1024).toFixed(1)} GB VRAM</span>
          )}
          <span className="text-[#444]">
            ctx {currentModel?.contextSize.toLocaleString() ?? '?'}
          </span>
        </div>
      )}

      {/* Error */}
      {info.phase === 'error' && (
        <div className="text-[10px] font-mono text-red-800 truncate">{info.error}</div>
      )}
    </div>
  )
}
