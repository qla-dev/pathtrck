import { Box, CalendarClock, CalendarDays, Hash, Ruler, Tags, Truck, Warehouse, Weight, type LucideIcon } from 'lucide-react';
import { ui } from '../../i18n';
import { cn } from '../../lib/cn';
import { formatDate } from '../../lib/dates';
import type { Language, Load } from '../../types';
import { Card } from '../ui/Card';

type Props = {
  lang: Language;
  load: Load;
  isStorage: boolean;
  equipment: string;
  transportLabel: string;
  transportIcon: LucideIcon;
  displayedRequirements: string[];
};

type Tile = { label: string; value: string; icon: LucideIcon; tone: string };

const CYAN = 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300';
const VIOLET = 'bg-violet-500/15 text-violet-600 dark:text-violet-300';
const AMBER = 'bg-amber-500/15 text-amber-600 dark:text-amber-300';
const EMERALD = 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300';
const EMPTY = '—';

const getGoodsTone = (goodsType: string) =>
  goodsType === 'Flammable'
    ? 'text-amber-500 bg-amber-500/10 border-amber-500/30'
    : goodsType === 'Fragile'
      ? 'text-cyan-500 bg-cyan-500/10 border-cyan-500/30'
      : goodsType === 'High Value'
        ? 'text-violet-500 bg-violet-500/10 border-violet-500/30'
        : 'text-slate-500 bg-slate-500/10 border-slate-500/30';
function OverviewTile({ label, value, icon: Icon, tone }: Tile) {
  return (
    <Card className="min-w-0 border-white/80 bg-white/70 shadow-sm backdrop-blur-sm dark:border-white/15 dark:bg-white/8"
      contentClassName="flex h-full items-center gap-2 px-2 py-0">
      <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-md', tone)}>
        <Icon className="h-3.5 w-3.5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[9px] font-bold uppercase leading-3 tracking-wide text-slate-500 dark:text-slate-400" title={label}>{label}</p>
        <p className="truncate text-xs font-bold leading-4" title={value}>{value}</p>
      </div>
    </Card>
  );
}

export function LoadOverview({ lang, load, isStorage, equipment, transportLabel, transportIcon: TransportIcon, displayedRequirements }: Props) {
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const clean = (value?: string) => value?.trim().toLowerCase();
  const units = [
    load.pallets ? `${load.pallets} ${u('warehouseView.palletsUnit', 'pallets')}` : '',
    load.volume ? `${load.volume} m³` : '',
  ].filter(Boolean).join(' · ');
  const base: Tile[] = [
    { label: u('legacy.loadDetails.cargoWeight', 'Weight'), value: load.weight ? `${load.weight} kg` : EMPTY, icon: Weight, tone: CYAN },
    { label: u('legacy.loadDetails.dimensions', 'Dimensions'), value: load.length && load.width && load.height
      ? `${load.length} × ${load.width} × ${load.height} m` : EMPTY, icon: Ruler, tone: VIOLET },
    { label: u('legacy.loadDetails.volume', 'Units / volume'), value: units || EMPTY, icon: Box, tone: AMBER },
    { label: u('reservation.equipment', 'Equipment'), value: equipment, icon: Truck, tone: EMERALD },
  ];
  const shownCode = load.goodsType.replace(/\s+/g, '');
  const hsCodes = [...new Map((load.hsCodes ?? []).flatMap(({ code }) => {
    const trimmed = code?.trim();
    const key = trimmed?.replace(/\s+/g, '');
    return trimmed && key !== shownCode ? [[key, trimmed] as const] : [];
  })).values()].join(', ');
  const shipmentType = load.cargoType.trim();
  const displayedTypes = [load.goodsType, load.transportMode, transportLabel, equipment].map(clean);
  const storageServices = [...new Set((load.storageServices ?? []).map(service => service.trim()).filter(Boolean))]
    .filter(service => !displayedRequirements.some(requirement => clean(requirement) === clean(service))).join(', ');
  const storageEnd = load.storageEndDate
    && ![load.deliveryWindowStart, load.deliveryWindowEnd].some(date => date?.slice(0, 10) === load.storageEndDate?.slice(0, 10))
    ? formatDate(load.storageEndDate, lang) : EMPTY;
  const extra: Tile[] = [];

  if (hsCodes) extra.push({ label: u('HS codes', 'HS codes'), value: hsCodes, icon: Hash, tone: CYAN });
  if (isStorage) {
    if (load.storageType) extra.push({ label: u('postLoadModal.warehouseStorageType', 'Storage type'),
      value: u(`postLoadModal.storageType.${load.storageType}`, load.storageType), icon: Warehouse, tone: VIOLET });
    if (load.isStorageOngoing || storageEnd !== EMPTY) extra.push({
      label: u('postLoadModal.warehouseEndDate', 'Storage end date'),
      value: load.isStorageOngoing ? u('postLoadModal.warehouseOngoing', 'Ongoing') : storageEnd,
      icon: CalendarClock, tone: AMBER,
    });
    if (storageServices) extra.push({ label: u('postLoadModal.warehouseServices', 'Required services'),
      value: storageServices, icon: Tags, tone: EMERALD });
  } else {
    if (shipmentType && !displayedTypes.includes(clean(shipmentType))) extra.push({
      label: u('postLoadModal.cargoModel', 'Shipment type'), value: shipmentType, icon: Tags, tone: VIOLET,
    });
    if (load.transitDays && Number.isFinite(load.transitDays) && load.transitDays > 0) extra.push({
      label: u('Transit time', 'Transit time'), value: `${load.transitDays} ${u('common.days', 'days')}`,
      icon: CalendarClock, tone: AMBER,
    });
  }

  const localized = lang === 'de'
    ? { reference: 'Sendungsnummer', estimated: 'Geplante Abfahrt', actual: 'Tatsächliche Abfahrt' }
    : lang === 'en' || !lang
      ? { reference: 'Load reference', estimated: 'Estimated departure', actual: 'Actual departure' }
      : { reference: 'Broj tereta', estimated: 'Planirani polazak', actual: 'Stvarni polazak' };
  const reference = load.publicId?.trim();
  if (reference && ![load.trackingNumber, load.bookingReference, load.shipmentReference].map(clean).includes(clean(reference))) {
    extra.push({ label: localized.reference, value: reference, icon: Hash, tone: EMERALD });
  }
  if (!isStorage) {
    const shownTimes = new Set([load.pickupAt, load.pickupWindowStart, load.pickupWindowEnd].map(value => Date.parse(value || '')));
    const departures = [
      { label: localized.estimated, value: load.estimatedDeparture, tone: VIOLET },
      { label: localized.actual, value: load.actualDeparture, tone: CYAN },
    ];
    for (const { label, value, tone } of departures) {
      const time = Date.parse(value || '');
      if (!Number.isFinite(time) || shownTimes.has(time)) continue;
      shownTimes.add(time);
      extra.push({ label, value: formatDate(value, lang, true), icon: CalendarDays, tone });
    }
  }

  return (
    <Card className="rounded-xl text-slate-900 shadow-sm dark:text-white xl:col-span-5"
      contentClassName="relative isolate flex h-full flex-col p-4">
      <div className="absolute -right-16 -top-20 h-48 w-48 rounded-full bg-sky-100/70 blur-3xl dark:bg-sky-900/20" />
      <div className="absolute -bottom-24 left-1/3 h-44 w-44 rounded-full bg-emerald-100/60 blur-3xl dark:bg-emerald-900/15" />
      <div className="relative flex items-center justify-between gap-2">
        <p className="truncate text-[10px] font-black uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">{u('legacy.loadDetails.loadProfile', 'Load overview')}</p>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-cyan-500/50 bg-white/70 text-cyan-600 dark:bg-cyan-300/15 dark:text-cyan-200">
          <TransportIcon className="h-4 w-4" aria-hidden />
        </span>
      </div>
      <div className="relative mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className={cn('rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-wider', getGoodsTone(load.goodsType))}>{load.goodsType}</span>
        <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-700">{transportLabel}</span>
      </div>
      <div className="relative mt-3 min-h-[129px] flex-1 border-t border-sky-200/80 dark:border-white/10">
        <div className="absolute inset-x-0 bottom-0 top-3 grid auto-rows-[2.25rem] grid-cols-2 content-start gap-1.5 overflow-y-auto"
          role="region" aria-label={u('legacy.loadDetails.loadProfile', 'Load overview')} tabIndex={0}>
          {[...base, ...extra].map(tile => <OverviewTile key={tile.label} {...tile} />)}
        </div>
      </div>
    </Card>
  );
}
