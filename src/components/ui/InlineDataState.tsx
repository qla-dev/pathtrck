import { LoaderCircle } from 'lucide-react';
import { Button } from './Button';

export function InlineLoading({ label }: { label: string }) {
  return <span role="status" className="inline-flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
    <LoaderCircle aria-hidden className="size-4 animate-spin" />{label}
  </span>;
}

export const InlineDataState = ({ loading, error, empty, onRetry }: { loading: boolean; error?: string; empty: string; onRetry?: () => void }) => loading
  ? <div className="flex min-h-24 items-center justify-center"><InlineLoading label="Loading data..." /></div>
  : error ? <div className="flex min-h-24 flex-col items-center justify-center gap-2 text-sm text-rose-500"><span>{error}</span>{onRetry && <Button type="button" variant="outline" onClick={onRetry}>Retry</Button>}</div>
  : <div className="flex min-h-24 items-center justify-center text-sm text-slate-500">{empty}</div>;
