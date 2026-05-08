import { useState, useCallback, useEffect } from 'react'
import { initEngine, getRuntimeStats, checkAllCacheStatus, deleteCachedModel, MODEL_OPTIONS } from '../lib/webllm'
import type { MLCEngine } from '@mlc-ai/web-llm'

export type EnginePhase = 'idle' | 'loading' | 'ready' | 'error'

export interface EngineInfo {
  phase: EnginePhase
  progress: number
  progressText: string
  modelId: string
  selectedModelId: string
  contextSize: number
  tokensPerSecond: number
  gpuMemoryMB: number
  error: string
  cacheStatus: Record<string, boolean>
}

export function useEngine() {
  const [engine, setEngine] = useState<MLCEngine | null>(null)
  const [info, setInfo] = useState<EngineInfo>({
    phase: 'idle',
    progress: 0,
    progressText: '',
    modelId: '',
    selectedModelId: MODEL_OPTIONS[1].id, // default: Phi 3.5 Mini
    contextSize: MODEL_OPTIONS[1].contextSize,
    tokensPerSecond: 0,
    gpuMemoryMB: 0,
    error: '',
    cacheStatus: {},
  })

  const refreshCacheStatus = useCallback(async () => {
    const cacheStatus = await checkAllCacheStatus()
    setInfo(prev => ({ ...prev, cacheStatus }))
  }, [])

  // Check cache on mount
  useEffect(() => { refreshCacheStatus() }, [refreshCacheStatus])

  const selectModel = useCallback((modelId: string) => {
    const opt = MODEL_OPTIONS.find(m => m.id === modelId)
    setInfo(prev => ({
      ...prev,
      selectedModelId: modelId,
      contextSize: opt?.contextSize ?? 4096,
    }))
  }, [])

  const loadModel = useCallback(async () => {
    const { selectedModelId } = info
    setInfo(prev => ({ ...prev, phase: 'loading', progress: 0, progressText: 'Starting...', error: '' }))

    try {
      const e = await initEngine(selectedModelId, ({ progress, text }) => {
        setInfo(prev => ({ ...prev, progress, progressText: text }))
      })
      setEngine(e)
      setInfo(prev => ({ ...prev, phase: 'ready', modelId: selectedModelId, progress: 1, progressText: 'Ready' }))
      refreshCacheStatus()
    } catch (err) {
      setInfo(prev => ({ ...prev, phase: 'error', error: String(err) }))
    }
  }, [info, refreshCacheStatus])

  const refreshStats = useCallback(async () => {
    if (!engine) return
    const stats = await getRuntimeStats()
    setInfo(prev => ({ ...prev, ...stats }))
  }, [engine])

  const deleteModel = useCallback(async (modelId: string) => {
    await deleteCachedModel(modelId)
    refreshCacheStatus()
  }, [refreshCacheStatus])

  return { engine, info, selectModel, loadModel, refreshStats, deleteModel }
}
