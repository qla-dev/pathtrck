import { useState, type ComponentProps } from 'react';
import { Eye, FileText, Trash2 } from 'lucide-react';
import { ui } from '../../i18n';
import { cn } from '../../lib/cn';
import type { Language } from '../../types';
import { Button } from './Button';
import { IconSelect } from './IconSelect';
import { UploadField } from './UploadField';

export type UploadAttachment = {
  id: number | string;
  name: string;
  size?: number;
  reference?: string;
  open?: () => void;
  remove?: () => void;
};

type Props = Omit<ComponentProps<typeof UploadField>, 'action' | 'icon' | 'selection' | 'pickerTitle' | 'shape'> & {
  lang: Language;
  files: UploadAttachment[];
  selectedId?: string;
  onSelectFile?: (id: string) => void;
};

/** Keep the picker and the actions for the selected attachment in one field. */
export function DocumentUploadField({ lang, files, children, className, selectedId, onSelectFile, ...props }: Props) {
  const [selected, setSelected] = useState<string>();
  const file = files.find(item => String(item.id) === (onSelectFile ? selectedId : selected)) ?? files[0];
  const u = (key: string, fallback: string) => ui(lang, 'driverVerification.' + key, fallback);
  const blocked = props.disabled || props.busy;
  const add = props.multiple ? u('addAnother', 'Add another') : u('dropHere', 'Drop a file or click to browse');
  const size = file?.size ? Math.ceil(file.size / 1024) + ' KB' : '';
  const info = file && [file.name, file.reference, size].filter(Boolean).join(' · ');
  const view = file && u('view', 'View') + ' ' + file.name;
  const remove = file && u('remove', 'Remove') + ' ' + file.name;

  return (
    <UploadField {...props} className={cn('@container/upload', file && 'gap-1.5 pr-1', className)}
      pickerTitle={file ? add : undefined}
      selection={files.length > 1 && (
        <div className="min-w-0 flex-1" title={info}>
          <IconSelect embedded icon={FileText} ariaLabel={props.label + ' · ' + file.name} disabled={blocked}
            placeholder={props.label} value={String(file.id)} onChange={onSelectFile ?? setSelected}
            options={files.map((item, index) => ({
              value: String(item.id), label: (index + 1) + '/' + files.length + ' · ' + item.name, icon: FileText,
            }))} />
        </div>
      )}
      action={file && (
        <div className="flex shrink-0 items-center">
          {size && <span className="mr-1 hidden text-[11px] tabular-nums text-slate-500 @min-[19rem]/upload:inline dark:text-slate-400">{size}</span>}
          {file.open && <Button type="button" size="icon" variant="ghost" className="size-7 rounded-md text-primary"
            disabled={blocked} onClick={file.open} aria-label={view} title={view}><Eye className="size-4" /></Button>}
          {file.remove && <Button type="button" size="icon" variant="ghost" className="size-7 rounded-md text-slate-400 hover:text-rose-500"
            disabled={blocked} onClick={file.remove} aria-label={remove} title={remove}><Trash2 className="size-4" /></Button>}
        </div>
      )}>
      {file ? <span className="font-semibold text-slate-700 dark:text-slate-200" title={info}>{file.name}</span> : children}
    </UploadField>
  );
}
