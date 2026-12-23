import { formSubtitle } from '../../lib/formSubtitles';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Flatpickr from 'react-flatpickr';
import { Building2, CalendarDays, CheckCheck, ExternalLink, Layers, LayoutGrid, Lock, LockOpen, UserRoundPlus, Warehouse, type LucideIcon } from 'lucide-react';
import type { Language } from '../../types';
import { flatpickrI18n } from '../../i18n';
import { api } from '../../services/api';
import { useFormRecovery } from '../../hooks/useFormRecovery';
import { todayLocal } from '../../lib/fleetTourImport';
import { TableActionButton } from '../ui/TableActionButton';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Dialog } from '../ui/Dialog';
import { TrackingToolbar } from '../tracking/TrackingToolbar';
import { Notice } from '../ui/Notice';
import { InlineDataState } from '../ui/InlineDataState';
import { PageHeader } from '../ui/PageHeader';
import { FilterPillRow } from '../ui/FilterPillRow';
import { FilterDropdownRow, filterLabelWithCount, type FilterDropdown } from '../ui/FilterDropdownRow';
import { FleetTourResults } from './FleetTourResults';
import { StatusBadge } from '../ui/StatusBadge';
import { Label, SelectField, TextField } from '../modals/AddWarehouseModal/fields';
import { fleetCopy, fleetField as field, eventLabel, fleetEventText } from './fleetCopy';
import type { useFleetScope, FleetRow } from './FleetOperationsPanel';
import { FleetToursMap } from './FleetToursMap';
import { TourAssignmentDialog } from './TourAssignmentDialog';
import { TourImportAction } from './TourImportAction';
import { TourLoadEditor } from './TourLoadEditor';

/** Format a local Date as YYYY-MM-DD. */
const fmtDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Shift a YYYY-MM-DD day by a number of days, keeping local time. */
const shiftDay = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + days);
  return fmtDay(d);
};

const TOUR_DATE_CLASS = 'absolute inset-0 h-9 w-full cursor-pointer rounded-lg border border-slate-200 bg-white pl-8 pr-2 text-xs font-semibold text-slate-600 outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200';

/** Styled flatpickr day field (d.m.Y), matching the date filter on Tereti / Live tracking. */
const TourDateField = ({ value, onChange, lang }: { value: string; onChange: (value: string) => void; lang: Language }) => {
  const options = useMemo(
    () => ({ dateFormat: 'Y-m-d', altInput: true, altInputClass: TOUR_DATE_CLASS, altFormat: 'd.m.Y', locale: flatpickrI18n(lang), allowInput: true }),
    [lang],
  );
  return (
    <span className="relative block h-9">
      <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      <Flatpickr value={value} options={options} onChange={([date]: Date[]) => onChange(date ? fmtDay(date) : '')} className={TOUR_DATE_CLASS} />
    </span>
  );
};

export function FleetToursBoard({ lang, navItem, scope, initialDate = todayLocal(), layout = 'table', toolbar, onOpenLoad }: {
  lang: Language; layout?: 'table' | 'list' | 'grid' | 'map'; toolbar?: ReactNode;
  navItem: { icon: LucideIcon; label: string };
  scope: ReturnType<typeof useFleetScope>;
  initialDate?: string;
  onOpenLoad?: (id: string) => void;
}) {
  const t = fleetCopy(lang);
  const { company, context } = scope;
  // Imported tours carry their own operational day, so the board opens on a 30-day window
  // (…initialDate) instead of a single day — a fresh import is visible without hunting for its date.
  const defaultFrom = shiftDay(initialDate, -30);
  const [filters, setFilters] = useState({ from: defaultFrom, to: initialDate, depot_id: '', partner: '', status: '', search: '' });
  const [filtersOpen, setFiltersOpen] = useState(layout !== 'map');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{ data: FleetRow[]; last_page: number; total: number }>({ data: [], last_page: 1, total: 0 });
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<FleetRow | null>(null);
  const [detail, setDetail] = useState<FleetRow | null>(null);
  const [reopening, setReopening] = useState<FleetRow | null>(null);
  const [reason, setReason] = useState('');
  const sequence = useRef(0);
  const dispatch = context?.abilities?.includes('dispatch') ?? false;
  // A draft can fill an explicitly opened form, but must never select a tour or open a dialog.
  const draftKey = editing ? `assign-${editing.id}` : reopening ? `reopen-${reopening.id}` : undefined;
  const draftActive = !!draftKey && !!company && dispatch;
  const recovery = useFormRecovery({
    module: 'orders', formKey: 'FleetToursBoard', recordKey: draftKey, companyId: company || undefined,
    submitPaths: [`^/fleet-operations/${company}/tours/${editing?.id ?? reopening?.id}/${editing ? 'assign' : 'reopen'}$`],
  }, {
    draftKey,
    driver_id: editing?.driver_id,
    vehicle_id: editing?.vehicle_id,
    partner_url: editing?.partner_url,
    reason: editing ? editing.reason : reason,
  }, recovered => {
    if (!draftActive || recovered.draftKey !== draftKey) return;
    if (editing) {
      const { driver_id, vehicle_id, partner_url, reason } = recovered;
      setEditing(current => current?.id === editing.id ? { ...current, driver_id, vehicle_id, partner_url, reason } : current);
    } else if (reopening) {
      setReason(recovered.reason);
    }
  }, { active: draftActive, scopeReady: draftActive });

  const showMap = layout === 'map';
  const load = useCallback(async () => {
    if (!company) return;
    const current = ++sequence.current;
    setLoading(true);
    try {
      const query = new URLSearchParams({ ...filters, page: String(page), [showMap ? 'with_loads' : 'with_load_count']: '1' });
      const response = await api.fleetOperations.get<typeof result>(company, `tours?${query}`);
      if (current === sequence.current) { setResult(response.data); scope.setError(''); }
    } catch (error) {
      if (current === sequence.current) scope.setError(error instanceof Error ? error.message : String(error));
    } finally {
      if (current === sequence.current) setLoading(false);
    }
  }, [company, filters, page, scope.setError, showMap]);

  useEffect(() => {
    setResult({ data: [], last_page: 1, total: 0 });
    setPage(1);
    setFilters(current => ({ ...current, depot_id: '' }));
    setDetail(null);
    setEditing(null);
    setReopening(null);
  }, [company]);

  useEffect(() => {
    void load();
    return () => { sequence.current++; };
  }, [load]);

  async function run(callback: () => Promise<unknown>, refresh = true) {
    if (busy) return false;
    setBusy(true);
    scope.setError('');
    try {
      await callback();
      if (refresh) await load();
      return true;
    } catch (error) {
      scope.setError(error instanceof Error ? error.message : String(error));
      return false;
    } finally {
      setBusy(false);
    }
  }

  const action = (row: FleetRow, verb: string, payload: FleetRow = {}) => api.fleetOperations.send(company, `tours/${row.id}/${verb}`, payload);
  const getDetail = async (id: number) => setDetail((await api.fleetOperations.get(company, `tours/${id}`)).data);
  const open = (row: FleetRow) => { void run(() => getDetail(row.id), false); };
  const filter = (key: keyof typeof filters, value: string) => {
    setFilters(current => ({ ...current, [key]: value }));
    setPage(1);
  };
  const statusText = (status: string) => t(({ open: 'Otvorena', locked: 'Zaklju\u010dana', completed: 'Zavr\u0161ena tura' } as FleetRow)[status] || status);
  const statusBadge = (status: string) => (
    <StatusBadge icon={statusIcon[status]} className="text-[10px] uppercase"
      tone={status === 'completed' ? 'ok' : status === 'locked' ? 'info' : 'warn'}>
      {statusText(status)}
    </StatusBadge>
  );
  const hasActions = (row: FleetRow) => dispatch || /^https?:\/\//i.test(row.partner_url || '');
  const actions = (row: FleetRow) => !hasActions(row) ? null : <div className="flex flex-wrap items-center justify-end gap-2" onClick={event => event.stopPropagation()}>
    {dispatch && <>
      <TableActionButton icon={UserRoundPlus} label={t('Dodjela')} disabled={busy}
        onClick={() => setEditing({ ...row, reason: '', originalDriver: row.driver_id, originalVehicle: row.vehicle_id })} />
      {row.status === 'open'
        ? <TableActionButton icon={Lock} label={t('Zaključaj')} disabled={busy || !row.driver_id || !row.vehicle_id} onClick={() => void run(() => action(row, 'lock'))} />
        : <TableActionButton icon={LockOpen} label={t('Ponovo otvori')} disabled={busy} onClick={() => { setReopening(row); setReason(''); }} />}
      {row.status === 'locked' && <TableActionButton icon={CheckCheck} label={t('Završi turu')} disabled={busy} onClick={() => void run(() => action(row, 'complete'))} />}
    </>}
    {row.partner_url && /^https?:\/\//i.test(row.partner_url) &&
      <a href={row.partner_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 p-2 text-xs font-bold text-primary underline"><ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />{t('Partnerov sistem')}</a>}
  </div>;

  // Status quick-pills, mirroring the Loads (Tereti) filter row.
  const statusTone: Record<string, string> = {
    open: 'border-amber-400 text-amber-600 dark:text-amber-300',
    locked: 'border-sky-400 text-sky-600 dark:text-sky-300',
    completed: 'border-emerald-400 text-emerald-600 dark:text-emerald-300',
  };
  const statusIcon: Record<string, LucideIcon> = { open: LockOpen, locked: Lock, completed: CheckCheck };
  const statusPills = [
    {
      id: 'all', label: t('Svi statusi'), icon: <LayoutGrid />, active: !filters.status,
      count: !filters.status ? result.total : undefined,
      onClick: () => filter('status', ''),
    },
    ...['open', 'locked', 'completed'].map(status => {
      const Icon = statusIcon[status];
      return {
        id: status, label: statusText(status), icon: <Icon />, tone: statusTone[status],
        active: filters.status === status,
        count: filters.status === status ? result.total : undefined,
        onClick: () => filter('status', filters.status === status ? '' : status),
      };
    }),
  ];
  // Collapsible dropdown filters (date range, depot, partner) — like Tereti's advanced filters.
  const dateChanged = filters.from !== defaultFrom || filters.to !== initialDate;
  const advancedCount = [filters.depot_id, filters.partner].filter(Boolean).length + (dateChanged ? 1 : 0);
  const clearAdvanced = () => { setFilters(current => ({ ...current, from: defaultFrom, to: initialDate, depot_id: '', partner: '' })); setPage(1); };
  const activeFilters = [];
  if (filters.status) activeFilters.push({ key: 'status', label: statusText(filters.status), clear: () => filter('status', '') });
  if (dateChanged) activeFilters.push({
    key: 'date', label: [...new Set([filters.from, filters.to])].filter(Boolean).map(date => date.split('-').reverse().join('.')).join(' – '),
    clear: () => { setFilters(current => ({ ...current, from: defaultFrom, to: initialDate })); setPage(1); },
  });
  if (filters.depot_id) activeFilters.push({
    key: 'depot', label: context?.depot_records?.find((d: FleetRow) => String(d.id) === filters.depot_id)?.code || t('Depo i grad'),
    clear: () => filter('depot_id', ''),
  });
  if (filters.partner) activeFilters.push({ key: 'partner', label: filters.partner, clear: () => filter('partner', '') });
  const filterPills: FilterDropdown[] = [
    { id: 'all', label: t('Sve'), title: t('Sve'), icon: Layers, isActive: advancedCount === 0, content: null },
    {
      id: 'date', label: filterLabelWithCount(t('Datum'), dateChanged ? 1 : 0), title: t('Datum'), icon: CalendarDays, isActive: dateChanged,
      content: <div className="grid grid-cols-2 gap-2">
        <label className="grid gap-1"><Label>{t('Od')}</Label><TourDateField value={filters.from} onChange={value => filter('from', value)} lang={lang} /></label>
        <label className="grid gap-1"><Label>{t('Do')}</Label><TourDateField value={filters.to} onChange={value => filter('to', value)} lang={lang} /></label>
      </div>,
      onClear: () => { setFilters(current => ({ ...current, from: defaultFrom, to: initialDate })); setPage(1); },
    },
    {
      id: 'depot', label: filterLabelWithCount(t('Depo i grad'), filters.depot_id ? 1 : 0), title: t('Depo i grad'), icon: Warehouse, isActive: !!filters.depot_id,
      content: <SelectField aria-label={t('Depo i grad')} value={filters.depot_id} onChange={e => filter('depot_id', e.target.value)}>
        <option value="">{t('Svi dozvoljeni depoi')}</option>
        {context?.depot_records?.map((row: FleetRow) => <option value={row.id} key={row.id}>{[...new Set([row.code, row.name].filter(Boolean))].join(' · ')}</option>)}
      </SelectField>,
      onClear: () => filter('depot_id', ''),
    },
    {
      id: 'partner', label: filterLabelWithCount(t('Partner'), filters.partner ? 1 : 0), title: t('Partner'), icon: Building2, isActive: !!filters.partner,
      content: <TextField value={filters.partner} onChange={e => filter('partner', e.target.value)} aria-label={t('Partner')} />,
      onClear: () => filter('partner', ''),
    },
  ];

  return <div className="space-y-3">
    <PageHeader icon={navItem.icon} title={navItem.label} subtitle={`${t('Dnevne ture')} · ${t('Arhiva po danima')}`}
      actions={<TourImportAction key={company} lang={lang} scope={scope} onImported={date => {
        setPage(1);
        setFilters({ from: date, to: date, partner: '', status: '', search: '', depot_id: '' });
      }} />} />
    {scope.error && !editing && !reopening && <Notice static tone="bad">{scope.error}</Notice>}
    <FilterPillRow items={statusPills} />
    <TrackingToolbar lang={lang} query={filters.search} setQuery={value => filter('search', value)}
      placeholder={t('Pretraga')} filtersOpen={filtersOpen} toggleFilters={() => setFiltersOpen(open => !open)}
      activeFilters={activeFilters} clearFilters={() => {
        setFilters(current => ({ ...current, from: defaultFrom, to: initialDate, depot_id: '', partner: '', status: '' }));
        setPage(1);
      }} layoutControls={toolbar} />
    {filtersOpen && <FilterDropdownRow lang={lang} pills={filterPills} onClear={clearAdvanced} />}
    {layout === 'map'
      ? loading ? <InlineDataState loading empty="" /> : <FleetToursMap rows={result.data} lang={lang} onOpen={open} />
      : <FleetTourResults lang={lang} rows={result.data} loading={loading} layout={layout}
          onOpen={open} actions={result.data.some(hasActions) ? actions : undefined} statusBadge={statusBadge} />}
    {result.last_page > 1 && (
      <div className="flex items-center justify-end gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>{t('Prethodna')}</Button>
        <span className="text-sm">{page} / {result.last_page}</span>
        <Button variant="outline" size="sm" disabled={page >= result.last_page || loading} onClick={() => setPage(page + 1)}>{t('Sljedeća')}</Button>
      </div>
    )}
    {detail && <Dialog subtitle={[detail.tour.service_date, detail.tour.depot_name, detail.tour.partner].filter(Boolean).join(' · ')} title={`${t('ID ture')} · ${detail.tour.tour_code}`} onClose={() => setDetail(null)} closeLabel={t('Zatvori')} closeDisabled={busy}>
      <div className="mx-auto max-w-5xl space-y-5">
        <div>{actions(detail.tour)}</div>
        {detail.tour.import_source === 'amazon' && <Notice tone="info">Amazon DSP · {detail.tour.source_data?.transporter_id || '—'} · {detail.tour.source_data?.departure || '—'}</Notice>}
        <TourLoadEditor key={detail.tour.id} lang={lang} company={company} rows={detail.loads ?? []} busy={busy} canEdit={dispatch}
          onOpenLoad={onOpenLoad && (id => { setDetail(null); onOpenLoad(id); })}
          onSave={ids => run(async () => { await action(detail.tour, 'loads', { load_ids: ids }); await getDetail(detail.tour.id); })} />
        <h3 className="font-bold">{t('Historija promjena')}</h3>
        {detail.events.map((event: FleetRow) => <Card key={event.id} className="shadow-none">
          <p className="text-sm">{new Date(event.created_at).toLocaleString()} · {event.actor_name} · {t(eventLabel[event.action] || event.action)}</p>
          <p className="break-words text-xs text-slate-500">{fleetEventText(event.details)}</p>
        </Card>)}
      </div>
    </Dialog>}
    {editing && <TourAssignmentDialog lang={lang} scope={scope} tour={editing} busy={busy}
      onChange={setEditing} onClose={() => setEditing(null)}
      onSave={() => void run(async () => {
        await recovery.flush();
        await action(editing, 'assign', { driver_id: editing.driver_id || null, vehicle_id: editing.vehicle_id || null, partner_url: editing.partner_url || null, reason: editing.reason });
        await recovery.complete();
        setEditing(null);
        if (detail?.tour.id === editing.id) await getDetail(editing.id);
      })} />}
    {reopening && <Dialog subtitle={formSubtitle(lang, 'reopenTour')} title={`${t('Ponovo otvori')} · ${reopening.tour_code}`} closeLabel={t('Zatvori')} onClose={() => setReopening(null)} closeDisabled={busy}
      footer={<Button disabled={busy || !reason.trim()} onClick={() => void run(async () => {
        await action(reopening, 'reopen', { reason });
        setReopening(null);
        if (detail?.tour.id === reopening.id) await getDetail(reopening.id);
      })}>{t('Ponovo otvori')}</Button>}>
      {scope.error && <Notice tone="bad">{scope.error}</Notice>}
      <textarea className={field} aria-label={t('Razlog promjene')} value={reason} onChange={e => setReason(e.target.value)} />
    </Dialog>}
  </div>;
}
