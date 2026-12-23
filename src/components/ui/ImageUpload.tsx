import { ImagePlus, Loader2, X } from 'lucide-react';
import { useRef, useState, type DragEvent } from 'react';

import { api } from '../../services/api';
import { cn } from '../../lib/cn';

type Props = {
  value: string;
  onChange: (url: string) => void;
  /** circle for avatars, rect (default) for covers and logos. */
  shape?: 'circle' | 'rect';
  id?: string;
  placeholder?: string;
  uploadingLabel?: string;
  errorLabel?: string;
  disabled?: boolean;
  className?: string;
};

/**
 * A real image uploader sized like a text field (min-h-9, full width) so it drops into the same
 * form grid. Click or drag an image; it is uploaded through POST /auth/profile/image and the
 * returned public URL is handed back via onChange, so the surrounding form saves it like any URL.
 */
export function ImageUpload({
  value, onChange, shape = 'rect', id,
  placeholder = 'Drag an image or click to choose',
  uploadingLabel = 'Uploading…', errorLabel = 'Upload failed, try again',
  disabled, className,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [dragging, setDragging] = useState(false);

  const upload = async (file: File | undefined) => {
    if (!file || disabled || busy) return;
    setError(false);
    setBusy(true);
    try {
      onChange(await api.auth.uploadImage(file));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (!disabled) void upload(event.dataTransfer.files?.[0]);
  };

  const open = () => { if (!disabled && !busy) inputRef.current?.click(); };

  return (
    <div
      id={id}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-busy={busy}
      onClick={open}
      onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); } }}
      onDragOver={(event) => { event.preventDefault(); if (!disabled) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={cn(
        'flex min-h-9 w-full cursor-pointer items-center gap-2.5 rounded-lg border px-2 py-1.5 text-[13px] outline-none transition-colors focus-visible:border-primary',
        dragging ? 'border-primary bg-primary/5' : 'border-slate-200 bg-white hover:border-primary/50 dark:border-slate-700 dark:bg-slate-950',
        disabled && 'cursor-not-allowed opacity-60',
        className,
      )}
    >
      <span className={cn(
        'flex size-7 shrink-0 items-center justify-center overflow-hidden bg-slate-100 text-slate-400 dark:bg-slate-800',
        shape === 'circle' ? 'rounded-full' : 'rounded-md',
      )}>
        {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-3.5 w-3.5" />}
      </span>
      <span className="min-w-0 flex-1 truncate text-slate-500 dark:text-slate-400">
        {busy ? uploadingLabel : error ? <span className="text-rose-500">{errorLabel}</span>
          : value ? value.replace(/^.*\//, '') : placeholder}
      </span>
      {busy && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" />}
      {value && !busy && (
        <button
          type="button"
          aria-label="Remove image"
          onClick={(event) => { event.stopPropagation(); onChange(''); setError(false); }}
          className="shrink-0 rounded p-0.5 text-slate-400 transition-colors hover:text-rose-500"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ''; }}
      />
    </div>
  );
}
