import type { ReactNode } from 'react';

export function ReviewLayout({ children, summary }: { children: ReactNode; summary: ReactNode }) {
  return (
    <div className="grid items-start gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
      <div className="min-w-0">{children}</div>
      <aside className="min-w-0 space-y-4 lg:sticky lg:top-8">{summary}</aside>
    </div>
  );
}
