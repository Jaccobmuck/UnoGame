import React from 'react'

type Toast = { id: string; message: string }

const ToastCtx = React.createContext<{ push: (message: string) => void } | null>(null)

export function ToastProvider(props: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([])

  const push = React.useCallback((message: string) => {
    const id = String(Date.now()) + Math.random().toString(16).slice(2)
    setToasts((t: Toast[]) => [...t, { id, message }])
    window.setTimeout(() => setToasts((t: Toast[]) => t.filter((x: Toast) => x.id !== id)), 3500)
  }, [])

  return (
    <ToastCtx.Provider value={{ push }}>
      {props.children}
      <div className="toastWrap">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

export function useToast() {
  const ctx = React.useContext(ToastCtx)
  if (!ctx) throw new Error('ToastProvider missing')
  return ctx
}
