import type { ReactNode } from 'react';

import { cn } from '../../lib/cn';
import { DataTable, TableText } from './DataTable';
import { InlineDataState } from './InlineDataState';

export type RecordColumn<T> = {
  key: string;
  header: ReactNode;
  /** Defaults to the raw value of `row[key]`, or an em dash when it is empty. */
  render?: (row: T) => ReactNode;
  align?: 'left' | 'right';
  className?: string;
};

type Props<T> = {
  columns: RecordColumn<T>[];
  rows: T[];
  empty: string;
  rowKey?: (row: T, index: number) => string | number;
  onRowClick?: (row: T) => void;
  selectedKey?: string | number | null;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  /** Inner tables inside detail views and cards use the compact density. */
  dense?: boolean;
  /** Keep the column labels at the top of the scrolling page while the rows pass underneath. */
  stickyHeader?: boolean;
  /** Tailwind min-width class for wide list tables, e.g. 'min-w-[850px]'. */
  minWidth?: string;
  /** Size columns from the headers so cell content cannot change their widths. */
  fixedLayout?: boolean;
  footer?: ReactNode;
};

// The horizontal scroller captures CSS sticky positioning. Move the original thead
// vertically so its columns and horizontal scrolling always match the body.
function pinHeader(header: HTMLTableSectionElement | null) {
  const table = header?.closest('table');
  if (!header || !table) return;
  const viewport = table.closest('[data-view-content]');
  const scroller = viewport ?? window;
  const update = () => {
    const top = viewport?.getBoundingClientRect().top ?? 0;
    const bounds = table.getBoundingClientRect();
    const offset = Math.max(0, Math.min(top - bounds.top, bounds.height - header.offsetHeight));
    header.style.transform = offset ? `translateY(${offset}px)` : '';
    header.toggleAttribute('data-stuck', offset > 0);
  };
  const observer = new ResizeObserver(update);
  observer.observe(table);
  if (viewport) observer.observe(viewport);
  if (viewport?.firstElementChild) observer.observe(viewport.firstElementChild);
  scroller.addEventListener('scroll', update, { passive: true });
  update();
  return () => {
    observer.disconnect();
    scroller.removeEventListener('scroll', update);
    header.style.transform = '';
    header.removeAttribute('data-stuck');
  };
}

/**
 * Column-driven table on top of DataTable: list tables and the small inner tables of detail views.
 * Loading, error and empty states come from InlineDataState, so screens never hand-roll them.
 */
export function RecordTable<T extends Record<string, any>>({ columns, rows, empty, rowKey, onRowClick, selectedKey, loading = false, error, onRetry, dense = false, stickyHeader = false, minWidth, fixedLayout = false, footer }: Props<T>) {
  if (loading || error || !rows.length) return <InlineDataState loading={loading} error={error} empty={empty} onRetry={onRetry} />;
  const keyOf = (row: T, index: number) => rowKey ? rowKey(row, index) : (row.id ?? index);
  // Keep the Actions column visible while a wide table scrolls sideways.
  const stickyActions = columns[columns.length - 1]?.key === 'actions';

  return (
    <div className="overflow-x-auto">
      <DataTable dense={dense} stickyActions={stickyActions} className={cn(minWidth, fixedLayout && 'table-fixed')}>
        <thead ref={stickyHeader ? pinHeader : undefined}
          className={stickyHeader ? 'relative z-10 bg-white data-[stuck]:shadow-sm dark:bg-slate-900' : undefined}>
          <tr className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            {columns.map((column) => <th key={column.key} className={cn('whitespace-nowrap', column.align === 'right' && 'text-right', column.className)}>{column.header}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const key = keyOf(row, index);
            return (
              <tr
                key={key}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(onRowClick && 'cursor-pointer transition hover:bg-slate-50 dark:hover:bg-slate-800/40', selectedKey != null && selectedKey === key && 'bg-primary/5')}
              >
                {columns.map((column) => {
                  const value = column.render ? column.render(row) : row[column.key];
                  const content = value == null || value === '' ? '—' : value;
                  return (
                    <td key={column.key} className={cn(column.align === 'right' && 'text-right tabular-nums', column.className)}>
                      {typeof content === 'string' ? <TableText>{content}</TableText> : content}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
        {footer && <tfoot>{footer}</tfoot>}
      </DataTable>
    </div>
  );
}
