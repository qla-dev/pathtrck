import { formatDate } from '../../../lib/dates';
import { useState } from 'react';
import { NotebookPen } from 'lucide-react';
import type { Language } from '../../../types';
import { Label, TextareaField } from '../../modals/AddWarehouseModal/fields';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import type { Copy } from '../workforce/shared';
import type { ExitNote } from './useOffboarding';

export function ExitNotes({ notes, add, busy, lang, t }: { notes: ExitNote[]; add?: (note: string) => Promise<boolean>; busy: boolean; lang: Language; t: Copy }) {
  const [draft, setDraft] = useState('');

  return (
    <Card className="shadow-none xl:col-span-4" title={t('notes', 'Notes')} icon={NotebookPen}>
      {add && (
        <form className="space-y-2" onSubmit={async event => { event.preventDefault(); if (draft.trim() && await add(draft)) setDraft(''); }}>
          <label><Label>{t('common.note', 'Note')}</Label><TextareaField value={draft} onChange={setDraft} /></label>
          <Button type="submit" size="sm" disabled={busy || !draft.trim()}>{t('addNote', 'Add note')}</Button>
        </form>
      )}
      {notes.length ? (
        <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
          {notes.map(note => (
            <li key={note.id} className="space-y-1 py-2">
              <time dateTime={note.at} className="text-xs text-slate-500">{formatDate(note.at, lang, true)}</time>
              <p className="whitespace-pre-wrap break-words text-sm">{note.text}</p>
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-sm text-slate-500">{t('noNotes', 'No notes yet.')}</p>}
    </Card>
  );
}

