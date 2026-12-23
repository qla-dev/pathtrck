import { IconTile } from './IconTile';
import { useEffect, useState } from 'react';
import { CheckCircle2, CircleAlert, Info, TriangleAlert, X } from 'lucide-react';

import { cn } from '../../lib/cn';
import { dismissToast, subscribeToasts, type ToastItem, type ToastTone } from '../../lib/toast';

const TONES: Record<ToastTone, { icon: typeof Info; accent: string }> = {
  success: { icon: CheckCircle2, accent: 'bg-emerald-500/10 text-emerald-500' },
  error: { icon: CircleAlert, accent: 'bg-rose-500/10 text-rose-500' },
  warn: { icon: TriangleAlert, accent: 'bg-amber-500/10 text-amber-500' },
  info: { icon: Info, accent: 'bg-sky-500/10 text-sky-500' },
};

const LIFETIME = 6000;

function ToastCard({ item, onClose }: { item: ToastItem; onClose: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, item.duration ?? LIFETIME);
    return () => window.clearTimeout(timer);
  }, [onClose, item.duration]);

  const { icon: Icon, accent } = TONES[item.tone];
  return (
    <div className="toast-slide pointer-events-auto flex w-80 max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
      <IconTile className={cn('size-9 rounded-xl', accent)}>
        <Icon size={18} />
      </IconTile>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</p>
        {item.description && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{item.description}</p>}
      </div>
      <button
        type="button"
        aria-label="Zatvori"
        onClick={onClose}
        className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
      >
        <X size={15} />
      </button>
    </div>
  );
}

/** Bottom-right notification stack. Mount once, near the app root. */
export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => subscribeToasts(setItems), []);
  if (!items.length) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[200] flex flex-col gap-2">
      {items.map(item => (
        <ToastCard key={item.id} item={item} onClose={() => dismissToast(item.id)} />
      ))}
    </div>
  );
}
