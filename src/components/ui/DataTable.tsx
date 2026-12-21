import { forwardRef, type ComponentPropsWithoutRef } from 'react';

import { cn } from '../../lib/cn';

type DataTableProps = ComponentPropsWithoutRef<'table'> & {
  dense?: boolean;
};

/** Keep long text readable on hover without clipping interactive controls in a cell. */
export function TableText({ children, className }: { children: string; className?: string }) {
  return <span title={children} className={cn('block max-w-sm truncate', className)}>{children}</span>;
}

/** All record rows use the same height. Dense tables reduce type size and horizontal padding. */
export const DataTable = forwardRef<HTMLTableElement, DataTableProps>(
  ({ className, children, dense = false, ...props }, ref) => (
    <table
      ref={ref}
      className={cn(
        'w-full border-collapse border-slate-200 text-left dark:border-slate-800',
        dense ? 'text-xs' : 'text-[13px]',
        '[&_tr]:border-slate-100 [&_th]:border-slate-100 [&_td]:border-slate-100 dark:[&_tr]:border-slate-800 dark:[&_th]:border-slate-800 dark:[&_td]:border-slate-800',
        '[&>thead>tr]:border-b [&>thead>tr]:border-slate-200 [&>thead>tr]:text-[11px] [&>thead>tr]:leading-4 [&>thead>tr]:uppercase [&>thead>tr]:text-slate-500 dark:[&>thead>tr]:border-slate-800',
        '[&>thead>tr>th]:whitespace-nowrap [&>tfoot>tr>td]:px-2.5 [&>tfoot>tr>td]:py-1.5',
        '[&>tbody>tr]:h-11 [&>tbody>tr>td]:align-middle [&>tbody>tr>td]:whitespace-nowrap [&>tbody>tr>td]:leading-4 [&>tbody>tr>td]:py-0',
        dense
          ? '[&>thead>tr>th]:px-2 [&>thead>tr>th]:py-1.5 [&>tbody>tr>td]:px-2'
          : '[&>thead>tr>th]:px-2.5 [&>thead>tr>th]:py-2 [&>tbody>tr>td]:px-2.5',
        '[&>tbody>tr]:border-b [&>tbody>tr]:border-slate-100 dark:[&>tbody>tr]:border-slate-800 [&>tbody>tr:last-child]:border-b-0',
        className,
      )}
      {...props}
    >
      {children}
    </table>
  ),
);

DataTable.displayName = 'DataTable';
