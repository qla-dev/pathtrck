import { Building2, CheckCircle2, ClipboardCheck, Fuel, Gauge, MapPin, Route, ShieldAlert, UserRound, Wrench } from 'lucide-react';
import { cn } from '../../lib/cn';
import type { Language } from '../../types';
import { Button } from '../ui/Button';
import { HeaderButton } from '../ui/HeaderButton';
import { Notice } from '../ui/Notice';
import { StatusBadge } from '../ui/StatusBadge';
import type { FleetRow } from './FleetOperationsPanel';
import { fleetCopy, statusKey } from './fleetCopy';
import { VehicleSpecifications } from './VehicleSpecifications';
import {formatVehicleServiceDate} from './vehicleFormOptions';

export function VehicleStateActions({ lang, can, onStatus, onDepot, toolbar = false }: {
  lang: Language;
  can: (ability: string) => boolean;
  onStatus: () => void;
  onDepot: () => void;
  toolbar?: boolean;
}) {
  const t = fleetCopy(lang);
  const Action = toolbar ? HeaderButton : Button;
  return <>
    {can('status') && <Action type="button" variant="outline" onClick={onStatus}>{t('Promjena statusa')}</Action>}
    {can('depots') && <Action type="button" variant="outline" onClick={onDepot}>{t('Dodjela depoa')}</Action>}
  </>;
}

export function VehicleCommandCenter({ detail, lang, can, onHandover, onStatus, onDepot, onHistory, onDamages, onService, compact = false }: {
  compact?: boolean;
  detail: FleetRow; lang: Language; can: (ability: string) => boolean;
  onHandover: () => void; onStatus: () => void; onDepot: () => void; onHistory: () => void; onDamages: () => void; onService: () => void;
}) {
  const t = fleetCopy(lang), v = detail.vehicle;
  const archived = ['sold', 'returned', 'stolen'].includes(v.status);
  const latest = detail.last_handover;
  const pending = detail.pending_handovers;
  const damages = detail.open_damages;
  const tours: FleetRow[] = v.active_tours || [];
  const mileage = v.last_mileage;
  const locale = ['bs', 'hr', 'sr'].includes(lang) ? 'hr-HR' : lang === 'de' ? 'de-DE' : 'en-GB';
  const date = (value: string) => new Date(value).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' });
  return <div className="space-y-4">
    <div className={cn("grid grid-cols-2 gap-2", compact && "@min-[57rem]:grid-cols-1")}>
      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50"><p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">{t('Trenutni status')}</p><StatusBadge tone={v.dispatch_blocked ? "bad" : archived ? "muted" : "info"} icon={v.dispatch_blocked ? ShieldAlert : CheckCircle2}>{t(statusKey[v.status] || v.status)}</StatusBadge></div>
      <button type="button" onClick={onHistory} className="rounded-xl bg-slate-50 p-3 text-left hover:bg-sky-50 dark:bg-slate-800/50 dark:hover:bg-slate-800"><p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">{t('Kontrola primopredaje')}</p><span className={`text-xs font-bold ${pending ? 'text-rose-600 dark:text-rose-300' : 'text-slate-700 dark:text-slate-200'}`}>{pending == null ? '—' : pending > 0 ? `${pending} · ${t('Čeka pregled')}` : t('Nema otvorenih kontrola')}</span></button>
    </div>
    {!!v.dispatch_blocked && <Notice tone="bad">{t('Vozilo je blokirano za vožnju.')}</Notice>}
    {archived && <Notice tone="info">{t('Arhivirano vozilo')}</Notice>}
    <section className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"><div className="flex items-center gap-2"><UserRound className="h-4 w-4 text-primary" /><p className="text-xs text-slate-500">{t('Zaduženi vozač')}</p></div><p className="mt-1 text-sm font-bold">{v.assigned_driver?.name || t('Bez dodijeljenog vozača')}</p><div className="mt-3 border-t border-slate-200 pt-3 dark:border-slate-800"><p className="flex items-center gap-2 text-xs text-slate-500"><Route className="h-4 w-4 text-primary" />{t('Današnje ture')}</p>{tours.length ? <div className="mt-2 flex flex-wrap gap-2">{tours.map(tour => <span key={tour.id} className="rounded-lg bg-primary/10 px-2 py-1 text-xs font-semibold text-primary">{tour.partner} · {tour.tour_code}</span>)}</div> : <p className="mt-1 text-xs">{t('Nema aktivnih tura danas.')}</p>}</div></section>
    <dl className="grid grid-cols-2 gap-3 text-sm">{[
      [Building2, 'Matični depo', detail.home_depot?.name || '—'],
      [MapPin, 'Trenutni depo', detail.depot?.name || v.depot_name || '—'],
      ...(!compact ? [[Gauge, 'Kilometraža', mileage != null ? `${Number(mileage).toLocaleString(locale)} km` : '—']] : []),
      [Fuel, 'Gorivo pri primopredaji', latest?.fuel_level_percent != null ? `${latest.fuel_level_percent}%` : '—'],
    ].map(([Icon, label, value]: any) => <div key={label} className="min-w-0"><dt className="flex items-center gap-1.5 text-[11px] text-slate-500"><Icon className="h-3.5 w-3.5 shrink-0" />{t(label)}</dt><dd className="mt-1 break-words font-semibold">{value}</dd></div>)}</dl>
    {latest && <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/50"><ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><div><p className="font-semibold">{t('Posljednja primopredaja')} · #{latest.id}</p><p className="mt-1 text-slate-500">{date(latest.effective_at)}</p><p className="mt-1">{t(latest.review_status === 'pending' ? 'Čeka pregled' : 'Završena')}</p></div></div>}
    {can('damage') && <button type="button" onClick={onDamages} className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-left text-xs dark:border-slate-800"><span className="flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-primary" />{t('Otvoreni predmeti štete')}</span><strong>{damages ?? '—'}</strong></button>}
    <button type="button" onClick={onService} className="flex w-full items-center gap-2 rounded-xl border border-slate-200 p-3 text-left dark:border-slate-800"><Wrench className="h-4 w-4 shrink-0 text-primary" /><span className="min-w-0"><span className="block text-[11px] text-slate-500">{t('Sljedeći servis')}</span><span className="block break-words text-sm font-semibold">{v.features?.next_service ? formatVehicleServiceDate(v.features.next_service,locale) : t('Nije evidentirano')}</span></span></button>
    {!compact && <VehicleSpecifications vehicle={v} lang={lang} />}
    {!compact && <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
      {can('handover') && !archived && <Button onClick={onHandover}>{t('Primopredaja vozila')}</Button>}
      <VehicleStateActions lang={lang} can={can} onStatus={onStatus} onDepot={onDepot} />
    </div>}
  </div>;
}
