import { formSubtitle } from '../../lib/formSubtitles';
import { FormHeading } from '../ui/FormHeading';
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import type { Language } from '../../types';
import { api } from '../../services/api';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { TableActionButton } from '../ui/TableActionButton';
import { RecordTable } from '../ui/RecordTable';
import { Label, TextField } from '../modals/AddWarehouseModal/fields';
import type { FleetRow } from './FleetOperationsPanel';
import { fleetCopy } from './fleetCopy';

export function TourLoadEditor({ lang, company, rows, canEdit, onSave, onOpenLoad, busy }: {
  lang: Language; company: number; rows: FleetRow[]; canEdit: boolean;
  onSave: (ids: number[]) => Promise<boolean>; onOpenLoad?: (id: string) => void; busy: boolean;
}) {
  const t = fleetCopy(lang);
  const [selected, setSelected] = useState(rows);
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState<FleetRow[]>([]);
  const [error, setError] = useState('');
  const changed = selected.map(row => row.id).join(',') !== rows.map(row => row.id).join(',');
  const candidates = options.filter(row => !selected.some(item => item.id === row.id));

  useEffect(() => {
    if (!canEdit || query.trim().length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setError('');
      api.fleetOperations.get<FleetRow[]>(company, `tour-load-options?search=${encodeURIComponent(query.trim())}`, { signal: controller.signal })
        .then(response => { if (!controller.signal.aborted) setOptions(response.data); })
        .catch(error => { if (!controller.signal.aborted) setError(error.message); });
    }, 250);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [canEdit, company, query]);

  const move = (index: number, step: number) => {
    const next = [...selected];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    setSelected(next);
  };

  return <section className="space-y-3">
    <FormHeading subtitle={formSubtitle(lang, 'tourLoads')}>
      <h3 className="text-base font-bold">{t('Tereti na turi')}</h3>
    </FormHeading>
    {error && <Notice tone="bad">{error}</Notice>}
    {canEdit && <label className="block max-w-md">
      <Label>{t('Pretraži terete')}</Label>
      <TextField value={query} onChange={event => { setQuery(event.target.value); setOptions([]); }} />
    </label>}
    {candidates.length > 0 && <div className="grid gap-2 sm:grid-cols-2">
      {candidates.map(row => <Button variant="outline" key={row.id} disabled={busy || selected.length >= 100}
        onClick={() => setSelected(current => [...current, row])}>
        <Plus className="mr-2 h-4 w-4" />{row.tracking_number || row.booking_reference || row.title || `#${row.id}`}
      </Button>)}
    </div>}
    <RecordTable dense rows={selected} empty={t('Tura nema povezanih tereta.')} columns={[
      { key: 'tracking_number', header: t('Tereti'), render: row => onOpenLoad
        ? <button type="button" onClick={() => onOpenLoad(String(row.id))} className="font-bold text-primary">{row.tracking_number || row.booking_reference || `#${row.id}`}</button>
        : row.tracking_number || row.booking_reference || `#${row.id}` },
      { key: 'title', header: t('Naziv') },
      ...(canEdit ? [{ key: 'actions', header: t('Akcije'), align: 'right' as const, render: (row: FleetRow) => {
        const index = selected.findIndex(item => item.id === row.id);
        return <div className="flex items-center justify-end gap-1 sm:gap-2">
          <TableActionButton icon={ArrowUp} label={t('Gore')} title={t('Pomjeri gore')} disabled={busy || index === 0} onClick={() => move(index, -1)} />
          <TableActionButton icon={ArrowDown} label={t('Dolje')} title={t('Pomjeri dolje')} disabled={busy || index === selected.length - 1} onClick={() => move(index, 1)} />
          <TableActionButton icon={X} label={t('Ukloni teret')} disabled={busy} onClick={() => setSelected(current => current.filter(item => item.id !== row.id))} />
        </div>;
      } }] : []),
    ]} />
    {canEdit && <Button disabled={!changed || busy} onClick={() => void onSave(selected.map(row => Number(row.id)))}>{t('Sačuvaj terete')}</Button>}
  </section>;
}
