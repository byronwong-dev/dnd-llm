import { useState, useCallback, useRef, useEffect } from 'react'
import { useGameState } from './hooks/useGameState'
import { useEngine } from './hooks/useEngine'
import { useMetrics } from './hooks/useMetrics'
import { runTurn } from './agents/orchestrator'
import { hasSave, clearSave, loadState } from './lib/persistence'
import GamePanel from './components/game/GamePanel'
import DashboardPanel from './components/dashboard/DashboardPanel'
import ToastNotifications from './components/ui/ToastNotifications'
import type { LogEntry } from './components/game/StoryLog'
import type { Toast } from './components/ui/ToastNotifications'

type AppScreen = 'start' | 'game'

function generateId() {
  return Math.random().toString(36).slice(2)
}


export default function App() {
  const { state, dispatch, persistState, loadSavedState, resetGame } = useGameState()
  const { engine, info: engineInfo, selectModel, loadModel, refreshStats, deleteModel } = useEngine()
  const metrics = useMetrics()

  const [screen, setScreen] = useState<AppScreen>('start')
  const [playerName, setPlayerName] = useState('')
  const [showContinue, setShowContinue] = useState(false)
  const [logEntries, setLogEntries] = useState<LogEntry[]>([])
  const [streamingText, setStreamingText] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [dashOpen, setDashOpen] = useState(true)
  const [agentActivity, setAgentActivity] = useState('')
  const streamAccRef = useRef('')

  const addToast = useCallback((message: string, type: Toast['type'] = 'error') => {
    if (type === 'error') console.error('[RPG]', message)
    const id = generateId()
    setToasts(prev => [...prev, { id, message, type }])
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  // Check for saved game on mount
  useEffect(() => {
    if (hasSave()) setShowContinue(true)
  }, [])

  // Refresh engine stats periodically when ready
  useEffect(() => {
    if (engineInfo.phase !== 'ready') return
    const id = setInterval(refreshStats, 3000)
    return () => clearInterval(id)
  }, [engineInfo.phase, refreshStats])

  const addLog = useCallback((entry: Omit<LogEntry, 'id'>) => {
    setLogEntries(prev => [...prev, { ...entry, id: generateId() }])
  }, [])

  const handleContinue = useCallback(() => {
    const saved = loadState()
    const loaded = loadSavedState()
    if (loaded && saved) {
      const preface: LogEntry[] = [
        {
          id: 'resume-header',
          type: 'system',
          text: `── Resuming at Turn ${saved.turn} · ${saved.location.replace(/_/g, ' ')} ──`,
        },
      ]
      if (saved.memory_summary) {
        preface.push({ id: 'resume-summary', type: 'system', text: saved.memory_summary })
      }
      const recent = saved.history.slice(-8)
      const recentEntries: LogEntry[] = recent.map((h, i) => ({
        id: `resume-${i}`,
        type: h.role === 'user' ? 'player' : 'narration',
        text: h.content,
      }))
      setLogEntries([...preface, ...recentEntries])
      setScreen('game')
    }
  }, [loadSavedState])

  const handleNewGame = useCallback((name: string) => {
    clearSave()
    resetGame()
    dispatch({ type: 'SET_PLAYER_NAME', name })
    setScreen('game')
    addLog({
      type: 'system',
      text: `Welcome, ${name}. Your journey begins...`,
    })
  }, [resetGame, dispatch, addLog])

  // Persist whenever the turn counter advances
  useEffect(() => {
    if (state.turn > 0) persistState(state)
  }, [state.turn]) // eslint-disable-line react-hooks/exhaustive-deps

  // Listen for fire-and-forget memory compaction events
  useEffect(() => {
    function onCompacted(e: Event) {
      const { tokensSaved, summary } = (e as CustomEvent<{ tokensSaved: number; summary: string }>).detail
      metrics.recordCompaction(state.turn, tokensSaved, summary)
      addLog({ type: 'compaction', text: `memory compacted — ~${tokensSaved} tokens freed` })
    }
    window.addEventListener('memory:compacted', onCompacted)
    return () => window.removeEventListener('memory:compacted', onCompacted)
  }, [addLog, metrics, state.turn])

  const handlePlayerInput = useCallback(async (input: string) => {
    if (!engine || isStreaming) return

    setIsStreaming(true)
    streamAccRef.current = ''
    setStreamingText('')
    addLog({ type: 'player', text: input })

    try {
      const result = await runTurn({
        worldState: state,
        playerInput: input,
        dispatch,
        addTurnMetrics: metrics.recordTurn,
        onAgentStatus: (agent, status, detail) => {
          metrics.setAgentStatus(agent, status, detail)
          if (status === 'thinking') {
            setAgentActivity(detail ?? `${agent}...`)
          } else if (status === 'streaming') {
            setAgentActivity(detail ? `narrating · ${detail}` : 'narrating')
          } else {
            setAgentActivity('')
          }
        },
        onStoryToken: (token) => {
          streamAccRef.current += token
          setStreamingText(streamAccRef.current)
        },
        onError: (msg) => addToast(msg, 'error'),
      })

      setStreamingText('')
      setIsStreaming(false)
      if (result.narration) addLog({ type: 'narration', text: result.narration })
    } catch (err) {
      setStreamingText('')
      setIsStreaming(false)
      addToast(String(err), 'error')
    }
  }, [engine, isStreaming, state, dispatch, addLog, addToast, metrics])

  // ── Start screen ─────────────────────────────────────────────
  if (screen === 'start') {
    return (
      <div className="h-full flex items-center justify-center bg-[#0d0d0d]">
        <div className="border border-[#222] bg-[#0a0a0a] p-8 w-full max-w-md space-y-6 font-mono">
          <div>
            <div className="text-green-500 text-lg tracking-widest mb-1">REALM OF THE MODEL</div>
            <div className="text-[#555] text-xs">ai-powered fantasy rpg · runs locally in your browser</div>
          </div>

          {showContinue && (
            <div className="border border-[#1a1a1a] p-3 space-y-2">
              <div className="text-[#888] text-sm">Saved game found.</div>
              <div className="flex gap-2">
                <button
                  onClick={handleContinue}
                  className="px-3 py-1 text-sm border border-[#333] text-[#aaa] hover:border-green-800 hover:text-green-400 transition-colors"
                >
                  Continue
                </button>
                <button
                  onClick={() => { clearSave(); setShowContinue(false) }}
                  className="px-3 py-1 text-sm border border-[#222] text-[#555] hover:border-[#333] hover:text-[#777] transition-colors"
                >
                  New Game
                </button>
              </div>
            </div>
          )}

          {!showContinue && (
            <form
              onSubmit={e => {
                e.preventDefault()
                if (playerName.trim()) handleNewGame(playerName.trim())
              }}
              className="space-y-3"
            >
              <div className="text-[#666] text-xs">Enter your name to begin:</div>
              <div className="flex gap-2">
                <input
                  value={playerName}
                  onChange={e => setPlayerName(e.target.value)}
                  placeholder="Adventurer"
                  className="flex-1 bg-transparent border-b border-[#333] text-[#e0e0e0] text-sm placeholder-[#444] outline-none focus:border-[#555] pb-0.5"
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={!playerName.trim()}
                  className="px-4 py-1 border border-[#333] text-sm text-[#888] hover:border-green-800 hover:text-green-400 disabled:opacity-30 transition-colors"
                >
                  Begin
                </button>
              </div>
            </form>
          )}

          <div className="text-[#333] text-[10px] space-y-1">
            <div>Model runs in your browser via WebLLM.</div>
            <div>Download required on first use (~1.6 – 5 GB).</div>
            <div>Requires a browser with WebGPU support (Chrome 113+).</div>
          </div>
        </div>
      </div>
    )
  }

  // ── Game screen ───────────────────────────────────────────────
  return (
    <div className="h-full flex overflow-hidden">
      <ToastNotifications toasts={toasts} onDismiss={dismissToast} />
      {/* Mobile fallback */}
      <div className="md:hidden absolute inset-0 z-50 bg-[#0d0d0d] flex items-center justify-center p-8">
        <div className="font-mono text-center space-y-3">
          <div className="text-green-500 text-sm">REALM OF THE MODEL</div>
          <div className="text-[#666] text-xs">This experience requires a desktop browser<br/>with WebGPU support (Chrome 113+).</div>
        </div>
      </div>
      {/* Left — game */}
      <div className={`${dashOpen ? 'w-[60%]' : 'flex-1'} min-w-0 h-full`}>
        <GamePanel
          state={state}
          logEntries={logEntries}
          streamingText={streamingText}
          isStreaming={isStreaming}
          isEngineReady={engineInfo.phase === 'ready'}
          agentActivity={agentActivity}
          onSubmit={handlePlayerInput}
        />
      </div>

      {/* Collapse toggle strip */}
      <button
        onClick={() => setDashOpen(v => !v)}
        className="w-5 shrink-0 h-full flex items-center justify-center bg-[#0d0d0d] border-l border-r border-[#1a1a1a] text-[#333] hover:text-[#888] hover:bg-[#111] transition-colors text-xs font-mono"
        title={dashOpen ? 'Collapse dashboard' : 'Expand dashboard'}
      >
        {dashOpen ? '›' : '‹'}
      </button>

      {/* Right — dashboard */}
      {dashOpen && (
        <div className="w-[40%] min-w-0 h-full">
          <DashboardPanel
            engineInfo={engineInfo}
            onSelectModel={selectModel}
            onLoadModel={loadModel}
            onDeleteModel={deleteModel}
            agents={metrics.agents}
            turnHistory={metrics.turnHistory}
            compactionEvents={metrics.compactionEvents}
            totalApiCalls={metrics.totalApiCalls}
            totalTokens={metrics.totalTokens}
            avgMs={metrics.avgMs}
            currentTurn={state.turn}
          />
        </div>
      )}
    </div>
  )
}
