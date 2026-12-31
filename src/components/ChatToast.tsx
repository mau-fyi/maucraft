export interface ChatToastProps {
  message: string | null;
  tone?: 'success' | 'warning';
}

export function ChatToast({ message, tone = 'success' }: ChatToastProps) {
  if (!message) {
    return null;
  }

  const borderClass = tone === 'warning' ? 'border-rose-400' : 'border-emerald-400';
  const tagClass = tone === 'warning' ? 'text-rose-300' : 'text-amber-400';

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="mc-chat-toast"
      className={`pointer-events-none fixed bottom-5 left-5 z-50 max-w-md border-l-4 bg-stone-950/90 px-3.5 py-2 text-xs font-semibold text-amber-50 shadow-2xl sm:text-sm ${borderClass}`}
    >
      <span className={`mr-1.5 font-bold ${tagClass}`}>[MauCraft]</span>
      <span>{message}</span>
    </div>
  );
}
