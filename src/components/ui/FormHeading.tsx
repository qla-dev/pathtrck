import type { ReactNode } from 'react';

export function FormHeading({ children, subtitle }: { children: ReactNode; subtitle: ReactNode }) {
  return (
    <div className="min-w-0">
      {children}
      {subtitle && (
        <div className="mt-0.5 text-[11px] font-normal leading-tight text-slate-500 dark:text-slate-400">
          {subtitle}
        </div>
      )}
    </div>
  );
}
