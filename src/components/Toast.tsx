import { CheckCircle2, Info, X } from 'lucide-react';

interface ToastProps {
  message: string;
  type?: 'success' | 'info';
  onDismiss: () => void;
}

export function Toast({ message, type = 'success', onDismiss }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[60] max-w-sm bg-light-primary text-light-on-primary border border-accent/80 rounded-[10px] shadow-xl px-4 py-3 flex items-center gap-3 toast-enter"
    >
      {type === 'success' ? (
        <CheckCircle2 className="w-5 h-5 text-accent shrink-0" aria-hidden="true" />
      ) : (
        <Info className="w-5 h-5 text-accent shrink-0" aria-hidden="true" />
      )}
      <p className="text-[13px] font-medium leading-snug flex-1">{message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="text-light-primary-container hover:text-light-on-primary cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}
