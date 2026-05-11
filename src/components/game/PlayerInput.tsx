import { useState, useRef, useEffect } from 'react'

interface PlayerInputProps {
  quickActions: string[]
  disabled: boolean
  onSubmit: (input: string) => void
}

export default function PlayerInput({ quickActions, disabled, onSubmit }: PlayerInputProps) {
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!disabled) inputRef.current?.focus()
  }, [disabled])

  function submit(text: string) {
    const trimmed = text.trim()
    if (!trimmed || disabled) return
    onSubmit(trimmed)
    setValue('')
  }

  return (
    <div className="border-t border-[#222] bg-[#0a0a0a]">
      {/* Thinking indicator */}
      {disabled && (
        <div className="px-3 py-1 flex items-center gap-1.5 border-b border-[#111]">
          <span className="flex gap-0.5">
            <span className="w-1 h-1 rounded-full bg-green-700 animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-1 h-1 rounded-full bg-green-700 animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-1 h-1 rounded-full bg-green-700 animate-bounce" style={{ animationDelay: '300ms' }} />
          </span>
          <span className="text-[#444] text-[10px] font-mono">thinking...</span>
        </div>
      )}

      {/* Quick action buttons */}
      {quickActions.length > 0 && (
        <div className="flex flex-wrap gap-1 px-3 pt-2">
          {quickActions.map((action, i) => (
            <button
              key={i}
              onClick={() => submit(action)}
              disabled={disabled}
              className="px-2 py-0.5 text-xs font-mono border border-[#2a2a2a] text-[#777] hover:border-[#555] hover:text-[#aaa] disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
            >
              {action}
            </button>
          ))}
        </div>
      )}

      {/* Text input row */}
      <form
        onSubmit={e => { e.preventDefault(); submit(value) }}
        className="flex items-center gap-2 px-3 py-2"
      >
        <span className="text-green-600 font-mono text-sm shrink-0">›</span>
        <input
          ref={inputRef}
          value={value}
          onChange={e => setValue(e.target.value)}
          disabled={disabled}
          placeholder={disabled ? '' : 'What do you do?'}
          className="flex-1 bg-transparent font-mono text-sm text-[#e0e0e0] placeholder-[#333] outline-none border-b border-[#1a1a1a] focus:border-[#3a3a3a] transition-colors disabled:opacity-40 pb-0.5"
        />
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="text-xs font-mono text-[#444] hover:text-[#777] disabled:opacity-20 disabled:cursor-not-allowed transition-colors shrink-0"
        >
          [enter]
        </button>
      </form>
    </div>
  )
}
