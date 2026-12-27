import { cn } from '../../lib/cn';

export function filterPillClass(active: boolean) {
  return cn(
    'inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
    active
      ? 'border-primary/40 bg-primary/10 text-primary'
      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600',
  );
}
