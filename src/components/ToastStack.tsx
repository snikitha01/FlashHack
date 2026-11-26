import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastItem } from '../types/festival';

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  return (
    <div className="toast-stack" role="region" aria-live="polite" aria-label="Notifications">
      <AnimatePresence>
        {toasts.map((toast) => {
          const accent =
            toast.kind === 'success'
              ? '#75E0B3'
              : toast.kind === 'error'
                ? '#FF6868'
                : toast.kind === 'warning'
                  ? '#FFBE55'
                  : '#B9A7FF';

          const Icon =
            toast.kind === 'success'
              ? CheckCircle2
              : toast.kind === 'error' || toast.kind === 'warning'
                ? AlertTriangle
                : Info;

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 24, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.96 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="toast-card"
              style={{ borderLeftColor: accent }}
            >
              <Icon size={16} color={accent} style={{ flexShrink: 0, marginTop: 2 }} />
              <div className="toast-card__body">
                <div className="toast-card__title">{toast.title}</div>
                {toast.detail && <div className="toast-card__detail">{toast.detail}</div>}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                data-cursor="button"
                className="toast-card__close"
                onClick={() => onDismiss(toast.id)}
              >
                <X size={14} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
