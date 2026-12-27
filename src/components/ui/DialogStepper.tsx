import { Check } from 'lucide-react';
import { cn } from '../../lib/cn';

export function DialogStepper({ steps, current, label, className }: {
  steps: readonly string[];
  current: number;
  label: string;
  className?: string;
}) {
  return (
    <ol aria-label={label} className={cn('flex shrink-0 items-center gap-1 sm:gap-1.5', className)}>
      {steps.map((step, index) => (
        <li key={step} aria-current={index === current ? 'step' : undefined} className={cn(
          'flex items-center gap-1.5 rounded-full p-1 text-[11px] font-bold transition sm:px-2.5 sm:py-1.5',
          index === current ? 'bg-primary text-white' : index < current
            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
            : 'bg-slate-100 text-slate-400 dark:bg-slate-800',
        )}>
          <span aria-hidden="true" className="flex size-4 items-center justify-center rounded-full bg-white/25">
            {index < current ? <Check className="size-2.5" /> : index + 1}
          </span>
          <span className="sr-only sm:not-sr-only">{step}</span>
        </li>
      ))}
    </ol>
  );
}
