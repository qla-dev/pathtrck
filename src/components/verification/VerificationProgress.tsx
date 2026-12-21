import { ShieldCheck } from 'lucide-react';
import { Card } from '../ui/Card';

export function VerificationProgress({ title, count, total, caption, hint }: {
  title: string;
  count: number;
  total: number;
  caption: string;
  hint: string;
}) {
  const percent = total ? Math.round(count / total * 100) : 0;
  return (
    <Card className="shadow-none" contentClassName="space-y-3 p-4">
      <div className="flex items-center gap-2 text-primary">
        <ShieldCheck className="size-4" />
        <h3 className="text-xs font-black uppercase tracking-wider">{title}</h3>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <strong className="text-3xl font-black tabular-nums text-primary">{percent}%</strong>
        <div className="min-w-36 flex-1">
          <div className="h-2 overflow-hidden rounded-full bg-primary/10" role="progressbar"
            aria-label={title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">{hint}</p>
        </div>
        <span aria-live="polite" className="text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400">
          {count} / {total} {caption}
        </span>
      </div>
    </Card>
  );
}
