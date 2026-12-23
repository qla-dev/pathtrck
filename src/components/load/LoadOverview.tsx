import { Box, CalendarClock, CalendarDays, Hash, Package, Ruler, Tags, Truck, Warehouse, Weight, type LucideIcon } from 'lucide-react';
import { ui } from '../../i18n';
import { cn } from '../../lib/cn';
import { formatDate } from '../../lib/dates';
import type { Language, Load } from '../../types';
import { HsCodeChip } from '../hs/HsCodeChip';
import { Card } from '../ui/Card';
import { HeaderStatCard } from '../ui/PageHeader';
import { StatusBadge } from '../ui/StatusBadge';
import { useLoadHsCodes } from './useLoadHsCodes';

type Props = {
  lang: Language;
  load: Load;
  isStorage: boolean;
  equipment: string;
  transportLabel: string;
  displayedRequirements: string[];
};

type Tile = { label: string; value: string; icon: LucideIcon; tone: string };

const CYAN = 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300';
const VIOLET = 'bg-violet-500/15 text-violet-600 dark:text-violet-300';
const AMBER = 'bg-amber-500/15 text-amber-600 dark:text-amber-300';
const EMERALD = 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300';
const EMPTY = '—';

export function LoadOverview({ lang, load, isStorage, equipment, transportLabel, displayedRequirements }: Props) {
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const hsCodes = useLoadHsCodes(load, lang);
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
  const shipmentType = load.cargoType.trim();
  const displayedTypes = [load.goodsType, load.transportMode, transportLabel, equipment].map(clean);
  const storageServices = [...new Set((load.storageServices ?? []).map(service => service.trim()).filter(Boolean))]
    .filter(service => !displayedRequirements.some(requirement => clean(requirement) === clean(service))).join(', ');
  const storageEnd = load.storageEndDate
    && ![load.deliveryWindowStart, load.deliveryWindowEnd].some(date => date?.slice(0, 10) === load.storageEndDate?.slice(0, 10))
    ? formatDate(load.storageEndDate, lang) : EMPTY;
  const extra: Tile[] = [];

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
    <div className={cn('flex min-w-0 flex-col gap-2', isStorage ? '@5xl/details:col-span-8' : '@5xl/details:col-span-5')}>
      <Card className="rounded-lg shadow-none" contentClassName="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
        <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-wider text-primary">
          <Package className="size-4" aria-hidden />
          {u('legacy.loadDetails.loadProfile', 'Load overview')}
        </p>
        {hsCodes.length ? (
          <div className="flex min-w-0 flex-wrap gap-1.5">
            {hsCodes.map(item => <HsCodeChip key={item.code} item={item} lang={lang} variant="selection" />)}
          </div>
        ) : load.goodsType && (
          <StatusBadge tone={load.goodsType === 'Flammable' ? 'warn' : 'muted'} className="max-w-full">
            <span className="truncate" title={load.goodsType}>{load.goodsType}</span>
          </StatusBadge>
        )}
      </Card>
      <div className={cn(
        'grid flex-1 auto-rows-fr grid-cols-2 gap-2',
        isStorage && '@5xl/details:grid-cols-4',
      )}>
        {[...base, ...extra].map(({ value, ...tile }) => (
          <HeaderStatCard
            key={tile.label}
            {...tile}
            className="rounded-lg px-2.5 shadow-none"
            value={<span className="text-[13px] font-bold leading-4 max-sm:line-clamp-2 sm:block sm:truncate" title={value}>{value}</span>}
          />
        ))}
      </div>
    </div>
  );
}
