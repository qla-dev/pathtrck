import { type ReactNode } from 'react';
import { CheckCircle2, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';

type Step = {
  id: string | number;
  label: ReactNode;
  icon: LucideIcon;
  completed?: boolean;
  onSelect?: () => void;
};

export function WizardStepper({ steps, current, label }: {
  steps: readonly Step[];
  current: Step['id'];
  label: string;
}) {
  return (
    <nav aria-label={label} className="shrink-0 border-b border-slate-100 px-2 py-3 dark:border-slate-800 sm:px-6">
      <div className="relative flex items-start">
        <span aria-hidden="true" className="pointer-events-none absolute top-3.5 h-px bg-slate-200 dark:bg-slate-700"
          style={{ left: `${50 / steps.length}%`, right: `${50 / steps.length}%` }} />
        {steps.map(({ id, label, icon: Icon, completed, onSelect }) => {
          const active = id === current;
          const done = !active && completed;
          const Item = onSelect ? 'button' : 'div';
          return (
            <Item key={id} type={onSelect ? 'button' : undefined} onClick={onSelect}
              aria-current={active ? 'step' : undefined}
              className={cn('relative flex min-w-0 flex-1 flex-col items-center gap-1.5 px-1', onSelect && 'cursor-pointer')}>
              <span aria-hidden="true" className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                active ? 'bg-primary text-white' : done ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-500 dark:bg-slate-800',
              )}>
                {done ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              </span>
              <span className={cn('text-balance text-[11px] font-bold leading-tight',
                active ? 'text-primary' : done ? 'text-emerald-600' : 'text-slate-500 dark:text-slate-400')}>
                {label}
              </span>
            </Item>
          );
        })}
      </div>
    </nav>
  );
}
