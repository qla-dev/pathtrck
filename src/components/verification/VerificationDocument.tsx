import { useId, useState, type ReactNode } from 'react';
import { Eye, FileText, Loader2 } from 'lucide-react';
import { ui } from '../../i18n';
import type { Language } from '../../types';
import { Label, TextField } from '../modals/AddWarehouseModal/fields';
import { Notice } from '../ui/Notice';
import { DocumentUploadField, type UploadAttachment } from '../ui/DocumentUploadField';
import { verificationCopy } from './copy';

export type EvidenceFile = UploadAttachment & { savedReference?: boolean };

type Props = {
  lang: Language;
  label: string;
  hint: string;
  required: boolean;
  files: EvidenceFile[];
  reference: string;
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
  lang, label, hint, required, files, reference, onReference, onBlur, onAdd,
  satisfied = files.length > 0, busy, disabled, saving, readOnly, children,
}: Props) {
  const u = (key: string, fallback: string) => ui(lang, 'driverVerification.' + key, fallback);
  const hintId = useId();
  const [invalid, setInvalid] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const selected = files.find(file => String(file.id) === selectedId) ?? files[0];
  const blocked = disabled || busy || readOnly;
  const add = (files: File[]) => {
    if (blocked || !files.length) return;
    const reject = files.some(file => !/\.(pdf|png|jpe?g|webp)$/i.test(file.name) || !file.size || file.size > 25 * 1024 * 1024);
    setInvalid(reject);
    if (!reject) {
      setSelectedId(undefined);
      onAdd(files);
    }
  };
  const number = u('documentNumber', 'Document number');
  const numberField = (
    <label className="relative mt-auto block min-w-0">
      <Label>{number}</Label>
      <TextField value={selected?.savedReference ? selected.reference ?? '' : reference}
        readOnly={selected?.savedReference} placeholder={selected?.savedReference ? '—' : number}
        maxLength={120} onChange={event => onReference(event.target.value)}
        disabled={blocked} onBlur={onBlur} aria-label={label + ' – ' + number} />
      {saving && <Loader2 className="absolute right-3 bottom-2.5 size-4 animate-spin text-primary" />}
    </label>
  );
  const title = <Label required={required}>{label}</Label>;
  const drop = u('dropHere', 'Drop a file or click to browse');

  return (
    <fieldset aria-label={label} className="flex min-w-0 flex-col gap-1.5 py-3 first:pt-0 last:pb-0"
      onDragOver={event => event.preventDefault()}
      onDrop={event => { event.preventDefault(); add(Array.from(event.dataTransfer.files)); }}>
      {readOnly ? title : (
        <>
          <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-end gap-2 sm:gap-4">
            <div className="min-w-0">
              {title}
              <DocumentUploadField lang={lang} files={files} label={label} describedBy={hintId} multiple accept=".pdf,.jpg,.jpeg,.png,.webp"
                selectedId={selectedId} onSelectFile={setSelectedId}
                disabled={disabled} busy={busy} onFiles={add}>
                {busy ? u('uploading', 'Uploading...') : (
                  <>
                    <span className="sm:hidden">{u('add', 'Add document')}</span>
                    <span className="hidden sm:inline">{drop}</span>
                  </>
                )}
              </DocumentUploadField>
            </div>
            {numberField}
          </div>
          <p id={hintId} className="text-xs leading-4 text-slate-500 dark:text-slate-400">{hint}</p>
          {invalid && <Notice static tone="bad">{verificationCopy(lang)('invalid')}</Notice>}
        </>
      )}
      {readOnly && files.map(file => (
        <div key={file.id} className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-800">
          <FileText className="size-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold" title={file.name}>{file.name}</p>
            {!!file.size && <p className="truncate text-xs text-slate-500">{Math.ceil(file.size / 1024)} KB</p>}
          </div>
          {file.reference && (
            <div className="min-w-0 flex-1 text-xs">
              <Label>{number}</Label>
              <p className="break-all">{file.reference}</p>
            </div>
          )}
          {file.open && <button type="button" disabled={disabled} onClick={file.open}
            aria-label={u('view', 'View') + ' ' + file.name} className="cursor-pointer p-1 text-primary"><Eye className="size-4" /></button>}
        </div>
      ))}
      {children}
      {readOnly && !satisfied && <p className="text-xs text-slate-500">{u('missing', 'Missing')}</p>}
    </fieldset>
  );
}
