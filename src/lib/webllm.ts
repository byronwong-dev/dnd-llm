import * as webllm from '@mlc-ai/web-llm'
import { hasModelInCache, deleteModelAllInfoInCache } from '@mlc-ai/web-llm'

export interface ModelOption {
  id: string
  label: string
  contextSize: number
  sizeHint: string
}

export const MODEL_OPTIONS: ModelOption[] = [
  {
    id: 'Llama-3.1-8B-Instruct-q4f32_1-MLC',
    label: 'Llama 3.1 8B',
    contextSize: 8192,
    sizeHint: '~5 GB',
  },
  {
    id: 'Phi-3.5-mini-instruct-q4f16_1-MLC',
    label: 'Phi 3.5 Mini',
    contextSize: 4096,
    sizeHint: '~2.2 GB',
  },
  {
    id: 'gemma-2-2b-it-q4f16_1-MLC',
    label: 'Gemma 2 2B',
    contextSize: 4096,
    sizeHint: '~1.6 GB',
  },
  {
    id: 'Mistral-7B-Instruct-v0.3-q4f16_1-MLC',
    label: 'Mistral 7B v0.3',
    contextSize: 8192,
    sizeHint: '~4.5 GB',
  },
]

export type EngineLoadProgress = {
  progress: number      // 0–1
  text: string
}

let _engine: webllm.MLCEngine | null = null
let _modelId: string | null = null

export async function initEngine(
  modelId: string,
  onProgress: (p: EngineLoadProgress) => void,
): Promise<webllm.MLCEngine> {
  if (_engine && _modelId === modelId) return _engine

  // Destroy previous engine if switching models
  if (_engine) {
    await _engine.unload()
    _engine = null
  }

  const engine = new webllm.MLCEngine()

  engine.setInitProgressCallback((report: webllm.InitProgressReport) => {
    onProgress({ progress: report.progress, text: report.text })
  })

  await engine.reload(modelId)

  _engine = engine
  _modelId = modelId
  return engine
}

export function getEngine(): webllm.MLCEngine | null {
  return _engine
}

export async function checkAllCacheStatus(): Promise<Record<string, boolean>> {
  const results = await Promise.all(
    MODEL_OPTIONS.map(m => hasModelInCache(m.id).then(cached => ({ id: m.id, cached })))
  )
  return Object.fromEntries(results.map(r => [r.id, r.cached]))
}

export async function deleteCachedModel(modelId: string): Promise<void> {
  await deleteModelAllInfoInCache(modelId)
}

export async function getRuntimeStats(): Promise<{ tokensPerSecond: number; gpuMemoryMB: number }> {
  if (!_engine) return { tokensPerSecond: 0, gpuMemoryMB: 0 }
  try {
    const stats = await _engine.runtimeStatsText()
    // Parse "decode: X tok/s, ..." format
    const decodeMatch = stats.match(/decode:\s*([\d.]+)\s*tok\/s/)
    const tokensPerSecond = decodeMatch ? parseFloat(decodeMatch[1]) : 0
    return { tokensPerSecond, gpuMemoryMB: 0 }
  } catch {
    return { tokensPerSecond: 0, gpuMemoryMB: 0 }
  }
}
