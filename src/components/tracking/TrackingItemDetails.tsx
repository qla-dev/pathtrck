import { Children, useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../../lib/cn';

type TrackingItemDetailsProps = {
  open: boolean;
  sideBarMode?: boolean;
  headerAction?: ReactNode;
  bodyClassName?: string;
  onClose: () => void;
  onExitComplete?: () => void;
  children: ReactNode;
};

export const TrackingItemDetails = ({ open, sideBarMode = false, headerAction, bodyClassName, onClose, onExitComplete, children }: TrackingItemDetailsProps) => {
  const [headerNavigation, ...bodyContent] = Children.toArray(children);

  useEffect(() => {
    if (!open || sideBarMode) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose, open, sideBarMode]);

  return (
    <AnimatePresence onExitComplete={onExitComplete}>
      {open && (
        <motion.div
          className={cn("fixed inset-0 z-140 bg-white dark:bg-slate-950 transition-[padding-right] duration-300 ease-out", sideBarMode && "lg:pr-[440px] xl:pr-[480px]")}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          <motion.div
            className="flex h-[100dvh] min-h-0 w-full flex-col overflow-hidden bg-white dark:bg-slate-950"
            initial={{ opacity: 0, y: 24, scale: 0.992 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.996 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <header className="relative z-[1200] flex min-h-14 shrink-0 flex-wrap items-center gap-2 border-b border-slate-100 bg-white px-3 py-1.5 dark:border-slate-800 dark:bg-slate-950">
              <div className="order-2 min-w-0 basis-full sm:order-first sm:flex-1">{headerNavigation}</div>
              <div className="ml-auto flex shrink-0 items-center gap-2">
                {headerAction}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close tracking item details"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-600 transition-all hover:border-primary hover:text-primary dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>
            {/* The top gap matches the header's own vertical breathing room, so the first card sits
                right under the tab bar instead of floating away from it. */}
            <div className={cn('min-h-0 flex-1 overflow-y-auto p-3', bodyClassName)}>{bodyContent}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
