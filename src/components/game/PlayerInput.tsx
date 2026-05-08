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

  const submit = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || disabled) return
    onSubmit(trimmed)
    setValue('')
  }

  return (
    <div className="border-t border-[#222] p-3 space-y-2 bg-[#0a0a0a]">
      {/* Quick action buttons */}
      {quickActions.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {quickActions.map((action, i) => (
            <button
              key={i}
              onClick={() => submit(action)}
              disabled={disabled}
              className="px-2 py-0.5 text-xs font-mono border border-[#333] text-[#888] hover:border-[#555] hover:text-[#aaa] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              {action}
            </button>
          ))}
        </div>
      )}

      {/* Text input row */}
      <form
        onSubmit={e => { e.preventDefault(); submit(value) }}
        className="flex gap-2"
      >
        <span className="text-green-500 font-mono text-sm self-center">›</span>
        <input
          ref={inputRef}
          value={value}
          onChange={e => setValue(e.target.value)}
          disabled={disabled}
          placeholder={disabled ? 'Thinking...' : 'What do you do?'}
          className="flex-1 bg-transparent font-mono text-sm text-[#e0e0e0] placeholder-[#444] outline-none border-b border-[#222] focus:border-[#444] transition-colors disabled:opacity-50 pb-0.5"
        />
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="text-xs font-mono text-[#555] hover:text-[#888] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          [enter]
        </button>
      </form>
    </div>
  )
}
