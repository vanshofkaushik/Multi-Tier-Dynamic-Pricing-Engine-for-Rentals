import { createContext, useCallback, useMemo, useRef, useState } from 'react';

export const ToastContext = createContext(null);
export const ToastStateContext = createContext([]);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextIdRef = useRef(1);

  const dismiss = useCallback((id) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, fading: true } : t))
    );
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 280);
  }, []);

  const show = useCallback(
    (message, type = 'info', duration = 3500) => {
      const id = nextIdRef.current++;
      setToasts((prev) => [...prev, { id, message, type, fading: false }]);
      setTimeout(() => {
        dismiss(id);
      }, duration);
    },
    [dismiss]
  );

  const actions = useMemo(
    () => ({
      show,
      dismiss,
      success: (msg, dur) => show(msg, 'success', dur),
      error: (msg, dur) => show(msg, 'error', dur),
      warning: (msg, dur) => show(msg, 'warning', dur),
      info: (msg, dur) => show(msg, 'info', dur)
    }),
    [show, dismiss]
  );

  return (
    <ToastContext.Provider value={actions}>
      <ToastStateContext.Provider value={toasts}>{children}</ToastStateContext.Provider>
    </ToastContext.Provider>
  );
}
