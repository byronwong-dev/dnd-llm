import { useEffect } from 'react'

export interface Toast {
  id: string
  message: string
  type: 'error' | 'warning'
}

interface ToastNotificationsProps {
  toasts: Toast[]
  onDismiss: (id: string) => void
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  useEffect(() => {
    const duration = toast.type === 'error' ? 30000 : 5000
    const timer = setTimeout(() => onDismiss(toast.id), duration)
    return () => clearTimeout(timer)
  }, [toast.id, toast.type, onDismiss])

  const styles = toast.type === 'error'
    ? 'border-red-800 bg-[#1a0000] text-red-400'
    : 'border-yellow-800 bg-[#1a1200] text-yellow-400'

  return (
    <div
      className={`pointer-events-auto font-mono text-xs border px-3 py-2 max-w-xs cursor-pointer ${styles}`}
      onClick={() => onDismiss(toast.id)}
    >
      <span className="opacity-60 mr-1">{toast.type === 'error' ? '[ERR]' : '[WARN]'}</span>
      {toast.message}
    </div>
  )
}

export default function ToastNotifications({ toasts, onDismiss }: ToastNotificationsProps) {
  if (toasts.length === 0) return null
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {toasts.map(t => (
        <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  )
}
