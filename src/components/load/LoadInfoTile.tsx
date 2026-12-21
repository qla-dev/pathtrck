import type { LucideIcon } from 'lucide-react';
import { Card } from '../ui/Card';
import { CompactCard } from '../ui/CompactCard';

type LoadInfoTileProps = {
  icon?: LucideIcon;
  label: string;
  value: string;
  tone?: string;
};

export function LoadInfoTile({ icon, label, value, tone = 'bg-primary/10 text-primary' }: LoadInfoTileProps) {
  const content = (
    <div className="min-w-0 [overflow-wrap:anywhere]">
      <p className="text-[10px] font-bold uppercase leading-3 tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-0.5 text-[13px] font-semibold leading-4 text-slate-900 dark:text-white">{value}</p>
    </div>
  );

  return icon
    ? <CompactCard icon={icon} tone={tone} className="px-2.5 py-1.5 shadow-none">{content}</CompactCard>
    : <Card className="min-w-0 rounded-xl shadow-none" contentClassName="px-2.5 py-1.5">{content}</Card>;
}
