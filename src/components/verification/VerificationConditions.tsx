import { Check, FileText, IdCard, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Card } from '../ui/Card';

type Condition = { title: string; description?: string; icon?: LucideIcon; checked: boolean; toggle: () => void };

export function VerificationConditions({ title, hint, items, disabled }: {
  title: string; hint: string; items: Condition[]; disabled?: boolean;
}) {
  return (
    <Card className="shadow-none" contentClassName="space-y-3 p-4">
      <div className="flex items-center gap-2 text-primary">
        <IdCard className="size-4 shrink-0" />
        <h3 className="text-xs font-black uppercase tracking-wider">{title}</h3>
      </div>
      <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">{hint}</p>
      <div className="space-y-2">
        {items.map(({ title, icon: Icon = FileText, description, checked, toggle }) => (
          <button
            key={title}
            type="button"
            aria-pressed={checked}
            disabled={disabled}
            onClick={toggle}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-xl border p-2.5 text-left transition enabled:cursor-pointer enabled:hover:border-primary/50',
              checked ? 'border-primary bg-primary/5' : 'border-slate-200 dark:border-slate-800',
            )}
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-bold text-slate-800 dark:text-white">{title}</span>
              {description && <span className="block text-[11px] text-slate-500 dark:text-slate-400">{description}</span>}
            </span>
            <span className={cn('flex size-4 shrink-0 items-center justify-center rounded-full border',
              checked ? 'border-primary bg-primary text-white' : 'border-slate-300 dark:border-slate-600')}>
              {checked && <Check className="size-3" />}
            </span>
          </button>
        ))}
      </div>
    </Card>
  );
}
