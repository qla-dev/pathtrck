import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Card } from '../ui/Card';
import { StatusBadge } from '../ui/StatusBadge';

type BidSummaryProps = {
  title: string;
  reference: string;
  location: string;
  status: string;
  children: ReactNode;
};

export function BidSummary({ title, reference, location, status, children }: BidSummaryProps) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();

  return (
    <div className="min-w-0 lg:h-full lg:min-h-0 lg:py-3 lg:pl-3">
      <Card className="shadow-none lg:h-full lg:overflow-y-auto" contentClassName="p-3">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={detailsId}
          className="flex w-full cursor-pointer items-center gap-2 text-left lg:hidden"
          onClick={() => setExpanded(open => !open)}
        >
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-500">{title}</span>
            <span className="block break-words text-sm font-bold text-slate-900 dark:text-white">{location || reference}</span>
          </span>
          <StatusBadge tone="ok">{status}</StatusBadge>
          <ChevronDown aria-hidden className={cn('size-4 shrink-0 transition-transform', expanded && 'rotate-180')} />
        </button>
        <div className="hidden items-start justify-between gap-2 lg:flex">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">{title}</p>
            <p className="truncate text-base font-black text-slate-900 dark:text-white">{reference}</p>
          </div>
          <StatusBadge tone="ok">{status}</StatusBadge>
        </div>
        <div id={detailsId} className={cn('mt-2 space-y-3 lg:block', !expanded && 'hidden')}>
          {children}
        </div>
      </Card>
    </div>
  );
}
