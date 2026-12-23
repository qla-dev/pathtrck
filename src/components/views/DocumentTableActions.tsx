import { Download, Trash2 } from 'lucide-react';
import { ui } from '../../i18n';
import type { Language } from '../../types';
import { TableActionButton } from '../ui/TableActionButton';

export function DocumentTableActions({ lang, onDownload, onDelete }: {
  lang: Language;
  onDownload: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center justify-end gap-2">
      <TableActionButton icon={Download} label={ui(lang, 'documents.download', 'Download')} onClick={onDownload} />
      <TableActionButton icon={Trash2} label={ui(lang, 'common.delete', 'Delete')} onClick={onDelete}
        className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10" />
    </div>
  );
}
