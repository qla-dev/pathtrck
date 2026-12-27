import { useState, type ReactNode } from 'react';
import { Eye, FileText, Loader2, Trash2 } from 'lucide-react';
import { ui } from '../../i18n';
import type { Language } from '../../types';
import { Label, TextField } from '../modals/AddWarehouseModal/fields';
import { Notice } from '../ui/Notice';
import { verificationCopy } from './copy';

export type EvidenceFile = {
  id: number | string;
  name: string;
  size?: number;
  reference?: string;
  open?: () => void;
  remove?: () => void;
};

type Props = {
  lang: Language;
  label: string;
  hint: string;
  required: boolean;
  files: EvidenceFile[];
  reference: string;
  showReference?: boolean;
  onReference: (reference: string) => void;
  onBlur?: () => void;
  onAdd: (files: File[]) => void;
  satisfied?: boolean;
  busy?: boolean;
  saving?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  children?: ReactNode;
};

export function VerificationDocument({
  lang, label, hint, required, files, reference, showReference = true, onReference, onBlur, onAdd,
  satisfied = files.length > 0, busy, disabled, saving, readOnly, children,
}: Props) {
  const u = (key: string, fallback: string) => ui(lang, 'driverVerification.' + key, fallback);
  const [invalid, setInvalid] = useState(false);
  const blocked = disabled || busy || readOnly;
  const add = (list: FileList | null) => {
    if (blocked || !list?.length) return;
    const files = Array.from(list);
    const reject = files.some(file => !/\.(pdf|png|jpe?g|webp)$/i.test(file.name) || !file.size || file.size > 25 * 1024 * 1024);
    setInvalid(reject);
    if (!reject) onAdd(files);
  };
  const number = u('documentNumber', 'Document number');

  return (
    <fieldset className="min-w-0 space-y-2"
      onDragOver={event => { if (!blocked) event.preventDefault(); }}
      onDrop={event => { if (!blocked) { event.preventDefault(); add(event.dataTransfer.files); } }}>
      <legend><Label required={required}>{label}</Label></legend>
      {!readOnly && (
        <>
          <TextField type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp" aria-label={label} disabled={blocked}
            className="file:cursor-pointer"
            onChange={event => { add(event.currentTarget.files); event.currentTarget.value = ''; }} />
          <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>
          {busy && <p role="status" className="flex items-center gap-2 text-xs text-primary">
            <Loader2 className="size-3.5 animate-spin" />{u('uploading', 'Uploading...')}
          </p>}
          {invalid && <Notice static tone="bad">{verificationCopy(lang)('invalid')}</Notice>}
        </>
      )}
      {files.map(file => (
        <div key={file.id} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-800">
          <FileText className="size-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold" title={file.name}>{file.name}</p>
            <p className="truncate text-xs text-slate-500">
              {[file.reference, file.size ? Math.ceil(file.size / 1024) + ' KB' : ''].filter(Boolean).join(' · ')}
            </p>
          </div>
          {file.open && <button type="button" disabled={disabled} onClick={file.open}
            aria-label={u('view', 'View') + ' ' + file.name} className="cursor-pointer p-1 text-primary"><Eye className="size-4" /></button>}
          {file.remove && !readOnly && <button type="button" disabled={blocked} onClick={file.remove}
            aria-label={u('remove', 'Remove') + ' ' + file.name} className="cursor-pointer p-1 text-slate-400 hover:text-rose-500">
            <Trash2 className="size-4" />
          </button>}
        </div>
      ))}
      {children}
      {readOnly && !satisfied && <p className="text-xs text-slate-500">{u('missing', 'Missing')}</p>}
      {!readOnly && showReference && (
        <label className="relative block">
          <Label>{number}</Label>
          <TextField value={reference} maxLength={120} onChange={event => onReference(event.target.value)}
            disabled={blocked} onBlur={onBlur} aria-label={label + ' – ' + number} />
          {saving && <Loader2 className="absolute right-3 bottom-2.5 size-4 animate-spin text-primary" />}
        </label>
      )}
    </fieldset>
  );
}
