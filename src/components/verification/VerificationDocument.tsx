import { IconTile } from '../ui/IconTile';
import { useState, type ReactNode } from 'react';
import { CheckCircle2, Eye, FileText, Hash, Loader2, Trash2, Upload } from 'lucide-react';
import { ui } from '../../i18n';
import { cn } from '../../lib/cn';
import type { Language } from '../../types';
import { TextField } from '../modals/AddWarehouseModal/fields';
import { Card } from '../ui/Card';
import { Notice } from '../ui/Notice';
import { StatusBadge } from '../ui/StatusBadge';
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
  const [dragging, setDragging] = useState(false);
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
    <Card className="shadow-none" contentClassName="flex h-full flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 -mx-4 border-b border-slate-200 px-4 pb-3 dark:border-slate-800">
        <div className="flex min-w-32 flex-1 items-center gap-2 text-primary">
          <IconTile><FileText className="size-4" /></IconTile>
          <h3 className="text-xs font-black uppercase tracking-wider [overflow-wrap:anywhere]">{label}{required && '\u00a0*'}</h3>
        </div>
        <StatusBadge tone={required || satisfied ? 'info' : 'muted'} icon={satisfied ? CheckCircle2 : undefined}
          className={cn('text-[10px]', (required || satisfied) && 'bg-primary/10 text-primary dark:text-primary')}>
          {satisfied ? u('onFile', 'On file') : required ? u('missing', 'Missing') : u('optional', 'Optional')}
        </StatusBadge>
      </div>
      <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">{hint}</p>
      {!readOnly && (
        <label
          onDragOver={e => { e.preventDefault(); if (!blocked) setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); add(e.dataTransfer.files); }}
          className={cn(
            'flex min-h-28 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed px-3 py-4 text-center transition-colors focus-within:ring-2 focus-within:ring-primary/30',
            blocked ? 'cursor-wait' : 'cursor-pointer hover:border-primary hover:bg-primary/5',
            dragging || busy ? 'border-primary bg-primary/10' : 'border-slate-300 dark:border-slate-700',
          )}
        >
          <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp" aria-label={label}
            disabled={blocked} className="sr-only"
            onChange={e => { add(e.currentTarget.files); e.currentTarget.value = ''; }} />
          <IconTile className="size-10 rounded-xl">
            {busy ? <Loader2 className="size-5 animate-spin" /> : <Upload className="size-5" />}
          </IconTile>
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
            {busy ? u('uploading', 'Uploading...') : u('dropHere', 'Drop a file or click to browse')}
          </span>
          <span className="text-[10px] text-slate-400">{u('accepted', 'PDF or image, up to 25 MB')}</span>
        </label>
      )}
      {invalid && <Notice static tone="bad">{verificationCopy(lang)('invalid')}</Notice>}
      {files.map(file => (
        <div key={file.id} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-950">
          <FileText className="size-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-bold" title={file.name}>{file.name}</p>
            <p className="truncate text-[10px] text-slate-500">
              {[file.reference, file.size ? Math.ceil(file.size / 1024) + ' KB' : ''].filter(Boolean).join(' · ')}
            </p>
          </div>
          {file.open && <button type="button" disabled={disabled} onClick={file.open}
            aria-label={u('view', 'View') + ' ' + file.name} className="cursor-pointer p-1 text-primary"><Eye className="size-4" /></button>}
          {file.remove && !readOnly && <button type="button" disabled={blocked} onClick={file.remove}
            aria-label={u('remove', 'Remove') + ' ' + file.name} className="cursor-pointer p-1 text-slate-400 hover:text-rose-500"><Trash2 className="size-4" /></button>}
        </div>
      ))}
      <div className="mt-auto space-y-2">
        {children}
        {!readOnly && showReference && (
          <div className="relative">
            <TextField icon={Hash} value={reference} maxLength={120} onChange={e => onReference(e.target.value)}
              disabled={blocked} onBlur={onBlur} placeholder={number} aria-label={label + ' – ' + number}
              className="h-10 rounded-xl bg-slate-50 pr-8" />
            {saving && <Loader2 className="absolute right-3 top-3 size-4 animate-spin text-primary" />}
          </div>
        )}
      </div>
    </Card>
  );
}
