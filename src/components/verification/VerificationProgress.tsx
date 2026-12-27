export function VerificationProgress({ title, count, total, caption, hint }: {
  title: string;
  count: number;
  total: number;
  caption: string;
  hint: string;
}) {
  const percent = total ? Math.round(count / total * 100) : 0;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
      <span role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
        className="font-semibold text-primary">{count} / {total} {caption}</span>
      <span>{hint}</span>
    </div>
  );
}
