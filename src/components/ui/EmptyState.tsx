import { IconTile } from './IconTile';
import { PackageSearch, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type EmptyStateProps = {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: ReactNode;
  className?: string;
};

export const EmptyState = ({
  title,
  description,
  icon: Icon = PackageSearch,
  action,
  className,
}: EmptyStateProps) => (
  <div
    data-list-empty
    className={cn('flex min-h-28 flex-1 flex-col items-center justify-center gap-2 px-4 py-5 text-center', className)}
  >
    <IconTile className="size-10 shrink-0">
      <Icon className="h-5 w-5" aria-hidden="true" />
    </IconTile>
    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{title}</p>
    {description && <p className="max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>}
    {action}
  </div>
);
