import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '../../lib/cn';

/** Render conditional instances inside AnimatePresence to retain the dialog during its exit. */
export const SmallModal = ({ children, labelledBy, onClose, closeDisabled = false, onEscape, className,
  modal = true, fullscreen = false, closeOnBackdrop = false }: {
  children: ReactNode;
  labelledBy: string;
  onClose: () => void;
  closeDisabled?: boolean;
  onEscape?: () => void;
  className?: string;
  modal?: boolean;
  fullscreen?: boolean;
  closeOnBackdrop?: boolean;
}) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const reducedMotion = useReducedMotion();
  const backdropPressed = useRef(false);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (modal) element?.showModal(); else element?.show();
    return () => element?.close();
  }, []);

  const closeOnEscape = () => {
    if (onEscape) onEscape();
    else if (!closeDisabled) onClose();
  };

  return <motion.dialog
      ref={dialog}
      data-fullscreen={fullscreen}
      aria-labelledby={labelledBy}
      onPointerDown={(event) => {
        backdropPressed.current = false;
        if (!closeOnBackdrop || event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        backdropPressed.current = event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom;
      }}
      onClick={(event) => {
        if (backdropPressed.current && event.target === event.currentTarget && !closeDisabled) onClose();
        backdropPressed.current = false;
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || event.defaultPrevented ||
          !(event.target instanceof Element) || event.target.closest('dialog') !== event.currentTarget) return;
        // Dialogs opened in the same browser activation can otherwise receive the same close request.
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) closeOnEscape();
      }}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        closeOnEscape();
      }}
      initial={{ opacity: 0, y: reducedMotion ? 0 : 12, scale: reducedMotion ? 1 : 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: reducedMotion ? 0 : 8, scale: reducedMotion ? 1 : 0.98, pointerEvents: 'none' }}
      transition={{ duration: reducedMotion ? 0 : 0.18, ease: 'easeOut' }}
      className={cn('m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-5 text-slate-800 shadow-xl backdrop:bg-black/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100',
        className, fullscreen && 'fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none rounded-none border-0')}
    >{children}</motion.dialog>;
};
