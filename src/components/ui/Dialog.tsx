import { IconTile } from './IconTile';
import { useId, type ReactNode } from 'react';
import { X, type LucideIcon } from 'lucide-react';

import { cn } from '../../lib/cn';
import { SmallModal } from './SmallModal';

const SIZES = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' } as const;

/** Titled dialog on SmallModal: header with icon, title and close, a body, and an optional sticky footer for actions. */
export const Dialog = ({ title, subtitle, icon: Icon, onClose, closeDisabled = false, closeLabel,
  size = 'md', footer, children, fullscreen = true, scrollBody = false,
  closeOnBackdrop = false, headerAction, stepper, bodyKey }: {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: LucideIcon;
  onClose: () => void;
  closeDisabled?: boolean;
  closeLabel: string;
  size?: keyof typeof SIZES;
  footer?: ReactNode;
  headerAction?: ReactNode;
  stepper?: ReactNode;
  bodyKey?: string | number;
  children: ReactNode;
  fullscreen?: boolean;
  scrollBody?: boolean;
  closeOnBackdrop?: boolean;
}) => {
  const titleId = useId();

  return (
    <SmallModal labelledBy={titleId} onClose={onClose} closeDisabled={closeDisabled}
      fullscreen={fullscreen} closeOnBackdrop={closeOnBackdrop}
      className={cn('flex-col p-0 open:flex', SIZES[size], scrollBody && 'overflow-hidden')}>
      <header className="sticky top-0 z-10 flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex min-w-0 items-center gap-3">
          {Icon && <IconTile className="size-9 rounded-xl"><Icon className="h-4 w-4" /></IconTile>}
          <div className="min-w-0">
            <h2 id={titleId} className={cn('text-base font-black text-slate-900 dark:text-white',
              headerAction ? 'break-words sm:truncate' : 'truncate')}>{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {headerAction}
          <button type="button" onClick={onClose} disabled={closeDisabled} aria-label={closeLabel} className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-500 hover:text-primary disabled:opacity-50 dark:bg-slate-800">
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </header>
      {stepper}
      <div key={bodyKey} className={scrollBody ? 'min-h-0 flex-1 overflow-y-auto overscroll-contain p-3' : 'grow shrink-0 p-3'}>{children}</div>
      {footer && <footer className="sticky bottom-0 flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-slate-200 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900">{footer}</footer>}
    </SmallModal>
  );
};
