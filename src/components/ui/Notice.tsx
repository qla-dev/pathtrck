import { isValidElement, useEffect, type ReactNode } from 'react';
import { CircleAlert, Info, TriangleAlert } from 'lucide-react';

import { cn } from '../../lib/cn';
import { toast, type ToastTone } from '../../lib/toast';

const TONES = {
  info: { box: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300', icon: Info },
  warn: { box: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300', icon: TriangleAlert },
  bad: { box: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300', icon: CircleAlert },
} as const;

const TOAST_TONE: Record<keyof typeof TONES, ToastTone> = { info: 'info', warn: 'warn', bad: 'error' };

/** Flatten a React node to its plain text, so a banner's message can ride a toast. */
function toText(node: ReactNode): string {
  if (node == null || node === false || node === true) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(toText).join('');
  if (isValidElement(node)) return toText((node.props as { children?: ReactNode }).children);
  return '';
}

type NoticeProps = {
  tone?: keyof typeof TONES;
  children: ReactNode;
  className?: string;
  /** Keep the classic inline box instead of flashing a toast (for banners that wrap an action). */
  static?: boolean;
};

/**
 * By default a Notice no longer sits in the page body: it flashes a single bottom-right
 * toast and renders nothing. Pass `static` for the rare banner that must stay inline,
 * e.g. one that wraps its own button.
 */
export const Notice = ({ tone = 'info', children, className, static: inline = false }: NoticeProps) => {
  const text = inline ? '' : toText(children).trim();
  useEffect(() => {
    if (!text) return;
    toast({ title: text, tone: TOAST_TONE[tone] });
  }, [text, tone]);

  if (!inline) return null;
  const { box, icon: Icon } = TONES[tone];
  return (
    <div role={tone === 'bad' ? 'alert' : undefined} className={cn('flex items-start gap-2 rounded-xl border px-3 py-2.5 text-sm', box, className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
};
