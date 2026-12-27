import type { LucideIcon } from 'lucide-react';

import { cn } from '../../lib/cn';
import { HorizontalScrollMenu } from './HorizontalScrollMenu';
import { filterPillClass } from './filterPill';

export type TabItem<T extends string> = { value: T; label: string; icon?: LucideIcon; count?: number; countTitle?: string };

type TabsProps<T extends string> = {
  value: T;
  onChange: (value: T) => void;
  items: TabItem<T>[];
  label: string;
  className?: string;
  variant?: 'underline' | 'pills';
};

/** Section tabs within a detail view. Pill tabs scroll horizontally in one row. */
export function Tabs<T extends string>({ value, onChange, items, label, className, variant = 'underline' }: TabsProps<T>) {
  const pills = variant === 'pills';
  const tabs = items.map(({ value: item, label: text, icon: Icon, count, countTitle }) => (
    <button
      key={item}
      type="button"
      role="tab"
      aria-selected={value === item}
      onClick={() => onChange(item)}
      className={pills ? filterPillClass(value === item) : cn(
        'inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 py-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
        value === item ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
      )}
    >
      {Icon && <Icon className={pills ? 'size-3.5 shrink-0' : 'h-4 w-4'} />}
      {text}
      {count !== undefined && (
        <span title={countTitle} className={cn(
          'rounded-full px-1.5 text-[10px] font-bold',
          countTitle ? 'bg-rose-500 text-white' : pills && value === item
            ? 'bg-primary text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-800',
        )}>{count}</span>
      )}
    </button>
  ));

  if (pills) {
    return <HorizontalScrollMenu ariaLabel={label} activeTab={value} className={className}>{tabs}</HorizontalScrollMenu>;
  }

  return (
    <div role="tablist" aria-label={label} className={cn('flex gap-3 overflow-x-auto overflow-y-hidden border-b border-slate-200 dark:border-slate-800', className)}>
      {tabs}
    </div>
  );
}
