import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type FilterPill = {
  id: string;
  label: string;
  icon: ReactNode;
  count?: number;
  tone?: string;
  title?: string;
  active: boolean;
  onClick: () => void;
};

type FilterPillRowProps = {
  items: FilterPill[];
  mapSwitch?: ReactNode;
};

export function FilterPillRow({ items, mapSwitch }: FilterPillRowProps) {
  // When the row no longer fits, split it into two balanced rows, then pairs.
  const columns = items.length <= 6
    ? '@min-[24rem]:basis-[calc((100%-1rem)/3)] @min-[45rem]:basis-0'
    : '@min-[32rem]:basis-[calc((100%-1.5rem)/4)] @min-[60rem]:basis-0';

  const pills = items.map(({ id, label, icon, count, tone, title, active, onClick }) => (
    <button
      key={id}
      type="button"
      aria-pressed={active}
      title={title}
      onClick={onClick}
      className={cn(
        'flex h-9 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full border text-xs font-bold transition hover:-translate-y-0.5 [&>svg]:size-4 [&>svg]:shrink-0',
        tone ?? 'border-slate-400 text-slate-600 dark:text-slate-300',
        mapSwitch ? 'min-w-max flex-1 px-2' : ['min-w-0 grow basis-[calc(50%-0.25rem)] px-1.5', columns],
        active && 'ring-2 ring-current ring-offset-2 dark:ring-offset-slate-950',
        mapSwitch && !active
          ? 'bg-white/25 backdrop-blur-md hover:bg-white/40 dark:bg-slate-900/25 dark:hover:bg-slate-900/40'
          : 'bg-white dark:bg-slate-900',
        mapSwitch && active && 'shadow-md ring-offset-white/40 dark:ring-offset-slate-900/40',
      )}
    >
      {icon}
      <span className="truncate">{label}</span>
      {count != null && <span className="shrink-0 opacity-70">{count}</span>}
    </button>
  ));

  if (!mapSwitch) return <div className="@container flex w-full flex-wrap gap-2">{pills}</div>;

  // Keep the map switch fixed while long lists scroll inside the remaining space.
  return (
    <div className="pointer-events-auto -mt-2 flex min-w-0 items-center gap-3">
      <div className="-mx-2 flex min-w-0 flex-1 gap-2 overflow-x-auto p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {pills}
      </div>
      <div className="flex shrink-0 rounded-xl bg-white/90 shadow-sm backdrop-blur-md dark:bg-slate-900">
        {mapSwitch}
      </div>
    </div>
  );
}
