import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

/** A fixed-size icon beside a heading or label. The border follows the icon's theme color. */
export function IconTile({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex size-6 shrink-0 items-center justify-center rounded-lg border border-current/25 bg-primary/10 text-primary',
        className,
      )}
    >
      {children}
    </span>
  );
}
