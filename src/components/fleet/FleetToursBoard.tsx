import { HeaderButton } from '../ui/HeaderButton';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { CalendarDays, FileUp } from 'lucide-react';
import type { Language } from '../../types';
import { api } from '../../services/api';
import { restoreFormValue, useFormRecovery } from '../../hooks/useFormRecovery';
import { todayLocal } from '../../lib/fleetTourImport';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { PageHeader } from '../ui/PageHeader';
import { RecordTable, type RecordColumn } from '../ui/RecordTable';
import { StatusBadge } from '../ui/StatusBadge';
import { Label, SelectField, TextField } from '../modals/AddWarehouseModal/fields';
import { fleetCopy, fleetField as field, eventLabel, fleetEventText } from './fleetCopy';
import { useFleetScope, type FleetRow } from './FleetOperationsPanel';
import { FleetToursMap } from './FleetToursMap';
import { TourImport } from './TourImport';
import { TourLoadEditor } from './TourLoadEditor';

export function FleetToursBoard({ lang, preferredCompany, layout = 'table', toolbar, onOpenLoad }: {
  lang: Language; preferredCompany?: number; layout?: 'table' | 'list' | 'grid' | 'map'; toolbar?: ReactNode;
  onOpenLoad?: (id: string) => void;
}) {
  const t = fleetCopy(lang);
  const scope = useFleetScope(preferredCompany);
  const { company, context } = scope;
  const [filters, setFilters] = useState({ from: todayLocal(), to: todayLocal(), depot_id: '', partner: '', status: '', search: '' });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{ data: FleetRow[]; last_page: number; total: number }>({ data: [], last_page: 1, total: 0 });
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [editing, setEditing] = useState<FleetRow | null>(null);
  const [detail, setDetail] = useState<FleetRow | null>(null);
  const [reopening, setReopening] = useState<FleetRow | null>(null);
  const [reason, setReason] = useState('');
  const sequence = useRef(0);
  const dispatch = context?.abilities?.includes('dispatch') ?? false;
  const recovery = useFormRecovery({
    module: 'orders', formKey: 'FleetToursBoard', recordKey: 'new', companyId: company || undefined,
    submitPaths: [`^/fleet-operations/${company}/tours/[^/]+/(?:assign|reopen)$`],
  }, { editing, reopening, reason }, recovered => {
    setEditing(previous => restoreFormValue(previous, recovered.editing));
    setReopening(previous => restoreFormValue(previous, recovered.reopening));
    setReason(previous => restoreFormValue(previous, recovered.reason));
  }, { active: !!editing || !!reopening, scopeReady: !!company && !!context });

  const load = useCallback(async () => {
    if (!company) return;
    const current = ++sequence.current;
    setLoading(true);
    try {
      const query = new URLSearchParams({ ...filters, page: String(page), with_loads: '1' });
      const response = await api.fleetOperations.get<typeof result>(company, `tours?${query}`);
      if (current === sequence.current) { setResult(response.data); scope.setError(''); }
    } finally {
      if (current === sequence.current) setLoading(false);
    }
  }, [company, filters, page, scope.setError]);

  useEffect(() => {
    setResult({ data: [], last_page: 1, total: 0 });
    setPage(1);
    setFilters(current => ({ ...current, depot_id: '' }));
    setDetail(null);
    setEditing(null);
    setReopening(null);
    setImporting(false);
  }, [company]);

  useEffect(() => {
    void load().catch(error => scope.setError(error.message));
    return () => { sequence.current++; };
  }, [load, scope.setError]);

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
  const statusBadge = (status: string) => <StatusBadge tone={status === 'completed' ? 'ok' : status === 'locked' ? 'info' : 'warn'}>{statusText(status)}</StatusBadge>;
  const driverName = (row: FleetRow) => row.driver_name || (row.source_driver_name ? `${t('Prijedlog voza\u010da')} · ${row.source_driver_name}` : '—');
  const actions = (row: FleetRow) => <div className="flex flex-wrap gap-2" onClick={event => event.stopPropagation()}>
    {dispatch && <>
      <Button size="sm" variant="outline" disabled={busy} onClick={() => setEditing({ ...row, reason: '', originalDriver: row.driver_id, originalVehicle: row.vehicle_id })}>{t('Dodjela')}</Button>
      {row.status === 'open'
        ? <Button size="sm" disabled={busy || !row.driver_id || !row.vehicle_id} onClick={() => void run(() => action(row, 'lock'))}>{t('Zaklju\u010daj')}</Button>
        : <Button size="sm" variant="outline" disabled={busy} onClick={() => { setReopening(row); setReason(''); }}>{t('Ponovo otvori')}</Button>}
      {row.status === 'locked' && <Button size="sm" disabled={busy} onClick={() => void run(() => action(row, 'complete'))}>{t('Zavr\u0161i turu')}</Button>}
    </>}
    {row.partner_url && /^https?:\/\//i.test(row.partner_url) &&
      <a href={row.partner_url} target="_blank" rel="noopener noreferrer" className="p-2 font-bold text-primary underline">{t('Partnerov sistem')}</a>}
  </div>;
  const columns: RecordColumn<FleetRow>[] = [
    { key: 'tour_code', header: t('ID ture'), render: row => <button className="font-bold text-primary" onClick={event => { event.stopPropagation(); open(row); }}>{row.tour_code}</button> },
    { key: 'service_date', header: t('Datum') }, { key: 'depot_name', header: t('Depo i grad') },
    { key: 'partner', header: t('Partner') }, { key: 'driver_name', header: t('Voza\u010d'), render: driverName },
    { key: 'plate', header: t('Tablice'), render: row => row.plate || row.selected_plate },
    { key: 'load_count', header: t('Tereti'), render: row => row.loads?.length ?? 0 },
    { key: 'status', header: t('Status'), render: row => statusBadge(row.status) },
    { key: 'actions', header: t('Akcije'), className: '[&>div]:flex-nowrap', render: actions },
  ];
  const needsReason = editing && editing.status !== 'open' &&
    (Number(editing.driver_id) !== Number(editing.originalDriver) || Number(editing.vehicle_id) !== Number(editing.originalVehicle));

  return <div className="space-y-3">
    <PageHeader icon={CalendarDays} title={t('Dnevne ture')} subtitle={t('Arhiva po danima')}
      actions={<HeaderButton disabled={!dispatch} onClick={() => setImporting(true)}><FileUp />{t('Dodaj ili uvezi ture')}</HeaderButton>} />
    {toolbar}
    {scope.error && !editing && !reopening && <Notice tone="bad">{scope.error}</Notice>}
    <Card className="shadow-none">
      <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-7">
        {scope.companies.length > 1 && <label><Label>{t('Kompanija')}</Label>
          <SelectField aria-label={t('Kompanija')} value={company} onChange={e => scope.setCompany(Number(e.target.value))}>
            {scope.companies.map(row => <option value={row.id} key={row.id}>{row.name}</option>)}
          </SelectField></label>}
        <label><Label>{t('Od')}</Label><TextField type="date" value={filters.from} onChange={e => filter('from', e.target.value)} /></label>
        <label><Label>{t('Do')}</Label><TextField type="date" value={filters.to} onChange={e => filter('to', e.target.value)} /></label>
        <label><Label>{t('Depo i grad')}</Label>
          <SelectField aria-label={t('Depo i grad')} value={filters.depot_id} onChange={e => filter('depot_id', e.target.value)}>
            <option value="">{t('Svi dozvoljeni depoi')}</option>
            {context?.depot_records?.map((row: FleetRow) => <option value={row.id} key={row.id}>{row.code} · {row.name}</option>)}
          </SelectField></label>
        <label><Label>{t('Partner')}</Label><TextField value={filters.partner} onChange={e => filter('partner', e.target.value)} /></label>
        <label><Label>{t('Status')}</Label><SelectField aria-label={t('Status')} value={filters.status} onChange={e => filter('status', e.target.value)}>
          <option value="">{t('Svi statusi')}</option>
          {['open', 'locked', 'completed'].map(status => <option key={status} value={status}>{statusText(status)}</option>)}
        </SelectField></label>
        <label><Label>{t('Pretraga')}</Label><TextField value={filters.search} onChange={e => filter('search', e.target.value)} /></label>
      </div>
    </Card>
    <div className="flex items-center justify-between gap-2 text-sm text-slate-500">
      <span>{result.total} · {t('Dnevne ture')}</span>
      <Button size="sm" variant="outline" disabled={busy || !company} onClick={() => void run(load, false)}>{t('Osvje\u017ei')}</Button>
    </div>
    {layout === 'table' ? <Card className="shadow-none" contentClassName="p-0">
      <RecordTable columns={columns} rows={result.data} minWidth="min-w-[880px]" loading={loading} empty={t('Nema zapisa.')} onRowClick={open} />
    </Card> : loading ? <Notice tone="info">{t('U\u010ditavanje…')}</Notice>
      : !result.data.length ? <Notice tone="info">{t('Nema zapisa.')}</Notice>
      : layout === 'map' ? <FleetToursMap rows={result.data} lang={lang} onOpen={open} />
      : <div className={layout === 'grid' ? 'grid gap-3 md:grid-cols-2 xl:grid-cols-3' : 'space-y-3'}>
        {result.data.map(row => <Card key={row.id} className="shadow-none">
          <div className="flex items-start justify-between gap-2">
            <button className="font-bold text-primary" onClick={() => open(row)}>{row.tour_code}</button>
            {statusBadge(row.status)}
          </div>
          <p className="mt-1 text-sm text-slate-500">{row.service_date} · {row.depot_name} · {row.partner}</p>
          <p className="my-2 text-sm">{driverName(row)} · {row.plate || row.selected_plate || '—'} · {t('Tereti')}: {row.loads?.length ?? 0}</p>
          {actions(row)}
        </Card>)}
      </div>}
    <div className="flex items-center justify-end gap-2">
      <Button variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>{t('Prethodna')}</Button>
      <span className="text-sm">{page} / {result.last_page}</span>
      <Button variant="outline" size="sm" disabled={page >= result.last_page || loading} onClick={() => setPage(page + 1)}>{t('Sljede\u0107a')}</Button>
    </div>
    {detail && <Dialog title={`${t('ID ture')} · ${detail.tour.tour_code}`} onClose={() => setDetail(null)} closeLabel={t('Zatvori')} closeDisabled={busy}>
      <div className="mx-auto max-w-5xl space-y-5">
        <p className="text-sm">{detail.tour.service_date} · {detail.tour.depot_name} · {detail.tour.partner}</p>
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
    {importing && <TourImport lang={lang} company={company} depots={context?.depot_records || []} onClose={() => setImporting(false)}
      onImported={async date => { setPage(1); setFilters(current => ({ ...current, from: date, to: date, partner: '', status: '', search: '', depot_id: '' })); setImporting(false); }} />}
    {editing && <Dialog title={`${t('Dodjela')} · ${editing.tour_code}`} closeLabel={t('Zatvori')} onClose={() => setEditing(null)} closeDisabled={busy}
      footer={<Button disabled={busy || (needsReason && !editing.reason.trim())} onClick={() => void run(async () => {
        await recovery.flush();
        await action(editing, 'assign', { driver_id: editing.driver_id || null, vehicle_id: editing.vehicle_id || null, partner_url: editing.partner_url || null, reason: editing.reason });
        await recovery.complete();
        setEditing(null);
        if (detail?.tour.id === editing.id) await getDetail(editing.id);
      })}>{t('Sa\u010duvaj')}</Button>}>
      <div className="mx-auto max-w-lg space-y-3">
        {scope.error && <Notice tone="bad">{scope.error}</Notice>}
        <label><Label>{t('Voza\u010d')}</Label><SelectField aria-label={t('Voza\u010d')} value={editing.driver_id || ''} onChange={e => setEditing({ ...editing, driver_id: Number(e.target.value) || null })}>
          <option value="">{t('Izaberi voza\u010da')}</option>
          {context?.drivers?.map((row: FleetRow) => <option key={row.id} value={row.id}>{row.name}</option>)}
        </SelectField></label>
        <label><Label>{t('Vozilo')}</Label><SelectField aria-label={t('Vozilo')} value={editing.vehicle_id || ''} onChange={e => setEditing({ ...editing, vehicle_id: Number(e.target.value) || null })}>
          <option value="">{t('Izaberi vozilo')}</option>
          {context?.vehicles?.filter((row: FleetRow) => Number(row.id) === Number(editing.originalVehicle) ||
            (Number(row.depot_id) === Number(editing.depot_id) && ['active', 'available', 'idle', 'in_use', 'depot'].includes(row.status) && !row.dispatch_blocked))
            .map((row: FleetRow) => <option key={row.id} value={row.id}>{row.registration_number}</option>)}
        </SelectField></label>
        <label><Label>{t('Link partnera')}</Label><TextField type="url" value={editing.partner_url || ''} onChange={e => setEditing({ ...editing, partner_url: e.target.value })} /></label>
        {needsReason && <>
          <Notice tone="info">{t('Promjena dodjele ponovo otvara turu radi provjere.')}</Notice>
          <label><Label required>{t('Razlog promjene')}</Label><TextField value={editing.reason} onChange={e => setEditing({ ...editing, reason: e.target.value })} /></label>
        </>}
      </div>
    </Dialog>}
    {reopening && <Dialog title={`${t('Ponovo otvori')} · ${reopening.tour_code}`} closeLabel={t('Zatvori')} onClose={() => setReopening(null)} closeDisabled={busy}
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
