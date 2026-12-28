import { ImagePlus, X } from 'lucide-react';
import { useState } from 'react';

import { api } from '../../services/api';
import { UploadField } from './UploadField';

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
 * A real image uploader sized like a text field so it drops into the same
 * form grid. Click or drag an image; it is uploaded through POST /auth/profile/image and the
 * returned public URL is handed back via onChange, so the surrounding form saves it like any URL.
 */
export function ImageUpload({
  value, onChange, shape = 'rect', id,
  placeholder = 'Drag an image or click to choose',
  uploadingLabel = 'Uploading…', errorLabel = 'Upload failed, try again',
  disabled, className,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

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

  return (
    <UploadField
      id={id} label={placeholder} accept="image/*" shape={shape} disabled={disabled} busy={busy}
      className={className} onFiles={files => void upload(files[0])}
      icon={value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="size-3.5" />}
      action={value && !busy && (
        <button type="button" aria-label="Remove image" disabled={disabled}
          onClick={() => { onChange(''); setError(false); }}
          className="shrink-0 rounded p-0.5 text-slate-400 transition-colors hover:text-rose-500">
          <X className="size-3.5" />
        </button>
      )}
    >
      {busy ? uploadingLabel : error ? <span className="text-rose-500">{errorLabel}</span>
        : value ? value.replace(/^.*\//, '') : placeholder}
    </UploadField>
  );
}
