import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Card } from '../ui/Card';
import { CompactCard } from '../ui/CompactCard';

export const loadInfoLabelClass = 'text-[10px] font-bold uppercase leading-3 tracking-wide text-slate-500 dark:text-slate-400';
export const loadInfoTextClass = 'text-[13px] leading-4 [overflow-wrap:anywhere]';
export const loadInfoValueClass = `${loadInfoTextClass} font-semibold text-slate-900 dark:text-white`;

type LoadInfoTileProps = {
  icon?: LucideIcon;
  label: string;
  value: string;
  tone?: string;
  highlight?: boolean;
};

export function LoadInfoTile({ icon, label, value, tone = 'bg-primary/10 text-primary', highlight = false }: LoadInfoTileProps) {
  const content = (
    <div className="min-w-0 [overflow-wrap:anywhere]">
      <p className={loadInfoLabelClass}>{label}</p>
      <p className={cn('mt-0.5', loadInfoValueClass, highlight && 'text-primary dark:text-primary')}>{value}</p>
    </div>
  );

  return icon
    ? <CompactCard icon={icon} tone={tone} className="px-2.5 py-1.5 shadow-none">{content}</CompactCard>
    : <Card className={cn('min-w-0 rounded-xl shadow-none', highlight && 'border-primary/20 bg-primary/5 dark:border-primary/20 dark:bg-primary/10')}
        contentClassName="px-2.5 py-1.5">{content}</Card>;
}
