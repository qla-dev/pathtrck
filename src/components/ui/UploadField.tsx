import { FilePlus2, Loader2 } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { cn } from '../../lib/cn';

type Props = {
  id?: string;
  label: string;
  describedBy?: string;
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  busy?: boolean;
  shape?: 'circle' | 'rect';
  icon?: ReactNode;
  children: ReactNode;
  selection?: ReactNode;
  pickerTitle?: string;
  action?: ReactNode;
  onFiles: (files: File[]) => void;
  className?: string;
};

/** Shared file picker. The owner handles validation, uploading and storage. */
export function UploadField({
  id, label, describedBy, accept, multiple, disabled, busy, shape, icon, children, selection, pickerTitle, action, onFiles, className,
}: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const blocked = disabled || busy;
  const select = (files: FileList | null) => {
    if (!files?.length || blocked || input.current?.matches(':disabled')) return;
    onFiles(multiple ? Array.from(files) : [files[0]]);
  };

  return (
    <div
      aria-busy={busy}
      onDragOver={event => {
        event.preventDefault();
        if (!blocked) setDragging(true);
      }}
      onDragLeave={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={event => {
        event.preventDefault();
        event.stopPropagation();
        setDragging(false);
        select(event.dataTransfer.files);
      }}
      className={cn(
        'flex h-field w-full items-center gap-2.5 rounded-field border pr-2 text-[13px] transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20',
        !!selection && 'gap-1.5 pr-1',
        dragging ? 'border-primary bg-primary/5' : 'border-slate-200 bg-white hover:border-primary/50 dark:border-slate-700 dark:bg-slate-950',
        disabled && !busy && 'opacity-60',
        className,
      )}
    >
      <label title={pickerTitle} className={cn('flex h-full items-center gap-2.5 p-[3px] pr-0',
        selection ? 'shrink-0' : 'min-w-0 flex-1', blocked ? 'cursor-not-allowed' : 'cursor-pointer')}>
        <input ref={input} id={id} type="file" className="sr-only" aria-label={label} aria-describedby={describedBy}
          accept={accept} multiple={multiple} disabled={blocked}
          onChange={event => { select(event.currentTarget.files); event.currentTarget.value = ''; }} />
        <span aria-hidden="true" className={cn(
          'flex aspect-square h-full shrink-0 items-center justify-center overflow-hidden bg-slate-100 text-slate-400 dark:bg-slate-800',
          shape === 'circle' ? 'rounded-full' : 'rounded-md',
        )}>
          {icon ?? <FilePlus2 className="size-3.5" />}
        </span>
        {!selection && <span aria-live="polite" className="min-w-0 flex-1 truncate text-slate-500 dark:text-slate-400">{children}</span>}
      </label>
      {selection}
      {busy && <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" />}
      {action}
    </div>
  );
}
