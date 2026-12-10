import { useContext } from 'react';
import { ToastStateContext } from '../context/ToastContext';
import { useToast } from '../hooks/useToast';

export default function ToastContainer() {
  const toasts = useContext(ToastStateContext);
  const { dismiss } = useToast();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      id="dynamic-toast-container"
      className="toast-container"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => {
        let icon = 'ℹ';
        if (toast.type === 'success') icon = '✓';
        else if (toast.type === 'error') icon = '✕';
        else if (toast.type === 'warning') icon = '⚠';

        return (
          <div
            key={toast.id}
            className={`toast-notification toast-${toast.type}${toast.fading ? ' fade-out' : ''}`}
            role="alert"
          >
            <span className="toast-icon" aria-hidden="true">
              {icon}
            </span>
            <span className="toast-text">{toast.message}</span>
            <button
              type="button"
              className="toast-close-btn"
              aria-label="Dismiss notification"
              onClick={() => dismiss(toast.id)}
              style={{
                background: 'none',
                border: 'none',
                color: 'inherit',
                opacity: 0.6,
                cursor: 'pointer',
                fontSize: '1.1rem',
                lineHeight: 1,
                padding: '0 0 0 8px',
                marginLeft: 'auto'
              }}
            >
              &times;
            </button>
          </div>
        );
      })}
    </div>
  );
}
