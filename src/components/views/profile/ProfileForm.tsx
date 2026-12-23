import { useId, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../../lib/cn';
import { IconTile } from '../../ui/IconTile';
import { Toggle } from '../../ui/Toggle';

export function ProfileToggle({ icon: Icon, title, hint, checked, disabled, onChange }: {
  icon: LucideIcon;
  title: string;
  hint?: ReactNode;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  const hintId = useId();
  return (
    <div className="flex items-center gap-3">
      <IconTile className="size-9 shrink-0 rounded-xl"><Icon size={18} /></IconTile>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        {hint && <p id={hintId} className="mt-0.5 text-xs leading-4 text-slate-500 dark:text-slate-400">{hint}</p>}
      </div>
      <Toggle checked={checked} disabled={disabled} aria-label={title}
        aria-describedby={hint ? hintId : undefined} onClick={() => onChange(!checked)} />
    </div>
  );
}

export function ProfileFooter({ children, sticky = true }: { children: ReactNode; sticky?: boolean }) {
  return (
    <footer className={cn(
      'flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-white px-4 py-2.5 sm:px-5 dark:border-slate-800 dark:bg-slate-900',
      // Offset the page padding and keep the mobile navigation clear.
      sticky && 'sticky -bottom-4 z-10 md:-bottom-3',
    )}>
      {children}
    </footer>
  );
}
