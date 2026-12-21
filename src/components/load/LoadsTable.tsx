import { useEffect, useMemo, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Building2,
  CalendarClock,
  ChevronRight,
  CreditCard,
  DollarSign,
  Flag,
  HandCoins,
  Handshake,
  Hash,
  MapPin,
  PackageSearch,
  Plane,
  Route,
  Scale,
  Ship,
  Train,
  Star,
  Timer,
  Truck,
  Warehouse,
  Wallet,
  Zap,
} from 'lucide-react';

import { trPaymentTerms, ui } from '../../i18n';
import { countryFlagUrl, estimateLoadDistanceKm, getCountryCode, parseLoadPriceValue, parseLoadWeightValue } from '../../lib/loadGeo';
import { formatShortDate } from '../../lib/loadDetails';
import { getBidState, getOfferLabel } from '../../lib/offerBid';
import { cn } from '../../lib/cn';
import type { TariffCategory } from '../../services/api';
import { Language, Load } from '../../types';
import { Button } from '../ui/Button';
import { DataTable } from '../ui/DataTable';
import { LoadCategoryBadges } from './LoadCategoryBadges';
import { getPickupDisplay, LoadLocationFlag } from './LoadLocationFlag';

type TableSortKey =
  | 'tracking'
  | 'pickup'
  | 'miles'
  | 'delivery'
  | 'priceTerms'
  | 'rate'
  | 'provider'
  | 'equipment'
  | 'weight'
  | 'commodity'
  | 'paymentTerms'
  | 'urgency';
type SortDirection = 'asc' | 'desc';
type TableSortState = { key: TableSortKey; direction: SortDirection } | null;

type LoadsTableProps = {
  lang: Language;
  loads: Load[];
  userId?: number;
  ownerMode?: boolean;
  storageMode?: boolean;
  tariffCategories?: TariffCategory[];
  onOpenDetails: (load: Load) => void;
};

const getSortValue = (load: Load, key: TableSortKey): string | number => {
  switch (key) {
    case 'tracking':
      return (load.trackingNumber || '').toLowerCase();
    case 'pickup':
      return (load.pickup || '').toLowerCase();
    case 'miles':
      return load.pickup?.trim() ? estimateLoadDistanceKm(load.pickup, load.delivery) : -1;
    case 'delivery':
      return load.delivery.toLowerCase();
    case 'priceTerms':
      return load.isNegotiable === false ? 'fixed' : 'negotiable';
    case 'rate':
      return parseLoadPriceValue(load.price);
    case 'provider':
      return (load.shipperName || load.author || '').toLowerCase();
    case 'equipment':
      return (load.truckType || '').toLowerCase();
    case 'weight':
      return parseLoadWeightValue(load.weight);
    case 'commodity':
      return (load.hsCodes?.[0]?.section || '').toLowerCase();
    case 'paymentTerms':
      return load.paymentTerms.toLowerCase();
    case 'urgency':
      return (load.urgency || 'Standard').toLowerCase();
    default:
      return '';
  }
};

const getPaymentTone = (value: string) =>
  value === 'In Advance'
    ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
    : value === 'On Delivery'
      ? 'bg-sky-500/10 text-sky-500 border-sky-500/30'
      : value === 'Deferred'
        ? 'bg-violet-500/10 text-violet-500 border-violet-500/30'
        : value === 'Negotiable'
          ? 'bg-amber-500/10 text-amber-500 border-amber-500/30'
          : 'bg-blue-500/10 text-blue-500 border-blue-500/30';

const getPaymentIcon = (value: string): LucideIcon =>
  value === 'In Advance'
    ? Wallet
    : value === 'On Delivery'
      ? HandCoins
      : value === 'Deferred'
        ? CalendarClock
        : value === 'Negotiable'
          ? Handshake
          : CreditCard;

const getUrgencyTone = (value: string) =>
  value === 'Express'
    ? 'bg-amber-500/10 text-amber-500 border-amber-500/30'
    : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30';

const getUrgencyIcon = (value: string): LucideIcon => (value === 'Express' ? Zap : Timer);

const toTextTone = (tone: string) =>
  tone
    .split(' ')
    .filter((cls) => cls.includes('text-'))
    .join(' ');

export const LoadsTable = ({ lang, loads, userId, ownerMode = false, storageMode = false, tariffCategories = [], onOpenDetails }: LoadsTableProps) => {
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const [sort, setSort] = useState<TableSortState>(null);

  const allColumns: Array<{ key: TableSortKey; label: string; icon: LucideIcon }> = [
    { key: 'tracking', label: u('Track no.', 'Track no.'), icon: Hash },
    { key: 'pickup', label: u('home.table.pickup', 'Pickup'), icon: MapPin },
    { key: 'miles', label: u('home.table.distance', 'Km'), icon: Route },
    { key: 'delivery', label: storageMode ? u('tracking.destination', 'Destination') : u('home.table.delivery', 'Delivery'), icon: Flag },
    { key: 'priceTerms', label: u('home.table.priceTerms', 'Price terms'), icon: Handshake },
    { key: 'rate', label: u('home.table.rate', 'Rate'), icon: DollarSign },
    { key: 'provider', label: u('home.table.provider', 'Provider'), icon: Building2 },
    { key: 'commodity', label: u('legacy.sidebarFilter.goodsType', 'Goods type'), icon: PackageSearch },
    { key: 'equipment', label: u('home.table.equipment', 'Equipment'), icon: Truck },
    { key: 'weight', label: u('home.table.weight', 'Weight'), icon: Scale },
    { key: 'paymentTerms', label: u('legacy.sidebarFilter.paymentTerms', 'Payment terms'), icon: CreditCard },
    { key: 'urgency', label: u('feed.filters.urgency', 'Urgency'), icon: Zap },
  ];

  const columns = allColumns.filter((column) => !storageMode || (column.key !== 'pickup' && column.key !== 'miles'));

  useEffect(() => {
    if (storageMode) setSort((current) => current?.key === 'pickup' || current?.key === 'miles' ? null : current);
  }, [storageMode]);

  const toggleSort = (key: TableSortKey) => {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return null;
    });
  };

  const rows = useMemo(() => {
    if (!sort) return loads;
    const items = [...loads];
    items.sort((a, b) => {
      const va = getSortValue(a, sort.key);
      const vb = getSortValue(b, sort.key);
      const comparison =
        typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb));
      return sort.direction === 'asc' ? comparison : -comparison;
    });
    return items;
  }, [loads, sort]);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const theadRef = useRef<HTMLTableSectionElement>(null);
  const thRefs = useRef<Array<HTMLTableCellElement | null>>([]);
  const cloneRowRef = useRef<HTMLDivElement>(null);
  const [isDocked, setIsDocked] = useState(false);
  const [metrics, setMetrics] = useState<{ top: number; left: number; width: number; colWidths: number[] } | null>(null);

  const measure = () => {
    const wrapperEl = wrapperRef.current;
    if (!wrapperEl) return;
    const rect = wrapperEl.getBoundingClientRect();
    const top = wrapperEl.closest('[data-view-content]')?.getBoundingClientRect().top ?? 0;
    const colWidths = thRefs.current.map((th) => th?.getBoundingClientRect().width || 0);
    setMetrics({ top, left: rect.left, width: rect.width, colWidths });
  };

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    const wrapperEl = wrapperRef.current;
    const resizeObserver = wrapperEl ? new ResizeObserver(measure) : null;
    if (wrapperEl && resizeObserver) {
      resizeObserver.observe(wrapperEl);
      const viewport = wrapperEl.closest('[data-view-content]');
      if (viewport) resizeObserver.observe(viewport);
    }
    return () => {
      window.removeEventListener('resize', measure);
      resizeObserver?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows.length, storageMode]);

  useEffect(() => {
    const el = theadRef.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const nextIsDocked = !entry.isIntersecting && entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0);
        if (nextIsDocked) measure();
        setIsDocked(nextIsDocked);
      },
      { root: el.closest('[data-view-content]'), threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isDocked && wrapperRef.current && cloneRowRef.current) {
      cloneRowRef.current.style.transform = `translateX(-${wrapperRef.current.scrollLeft}px)`;
    }
  }, [isDocked]);

  const handleWrapperScroll = (event: React.UIEvent<HTMLDivElement>) => {
    if (cloneRowRef.current) {
      cloneRowRef.current.style.transform = `translateX(-${event.currentTarget.scrollLeft}px)`;
    }
  };

  return (
    <div className="relative w-full">
      {isDocked && metrics && (
        <div
          className="fixed z-30 overflow-hidden border-b border-slate-200 bg-white text-[11px] font-bold uppercase leading-4 tracking-wider text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          style={{ top: metrics.top, left: metrics.left, width: metrics.width }}
        >
          <div ref={cloneRowRef} className="flex">
            {columns.map((column, index) => (
              <div key={column.key} style={{ width: metrics.colWidths[index] }} className="shrink-0 px-2.5 py-2">
                <button
                  type="button"
                  onClick={() => toggleSort(column.key)}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors hover:text-primary"
                >
                  <column.icon className="h-3.5 w-3.5" />
                  {column.label}
                  {sort?.key === column.key ? (
                    sort.direction === 'asc' ? (
                      <ArrowUp className="h-3 w-3 text-primary" />
                    ) : (
                      <ArrowDown className="h-3 w-3 text-primary" />
                    )
                  ) : (
                    <ArrowUpDown className="h-3 w-3 opacity-30" />
                  )}
                </button>
              </div>
            ))}
          </div>
          <div style={{ width: metrics.colWidths[columns.length] }} className="absolute inset-y-0 right-0 bg-white px-2.5 py-2 text-right dark:bg-slate-900">
            {u('home.table.action', 'Action')}
          </div>
        </div>
      )}

      <div
        ref={wrapperRef}
        onScroll={handleWrapperScroll}
        className="w-full overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
      >
      <DataTable className="min-w-[1080px] text-[13px] leading-4">
        <thead ref={theadRef}>
          <tr className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {columns.map((column, index) => (
              <th
                key={column.key}
                ref={(el) => { thRefs.current[index] = el; }}
                className="border-b border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900"
              >
                <button
                  type="button"
                  onClick={() => toggleSort(column.key)}
                  className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap transition-colors hover:text-primary"
                >
                  <column.icon className="h-3.5 w-3.5" />
                  {column.label}
                  {sort?.key === column.key ? (
                    sort.direction === 'asc' ? (
                      <ArrowUp className="h-3 w-3 text-primary" />
                    ) : (
                      <ArrowDown className="h-3 w-3 text-primary" />
                    )
                  ) : (
                    <ArrowUpDown className="h-3 w-3 opacity-30" />
                  )}
                </button>
              </th>
            ))}
            <th
              ref={(el) => { thRefs.current[columns.length] = el; }}
              className="sticky right-0 z-20 border-b border-slate-100 bg-white text-right dark:border-slate-800 dark:bg-slate-900"
            >
              {u('home.table.action', 'Action')}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((load) => {
            const offerCurrency = load.price.split(' ')[0] || 'EUR';
            const bidState = getBidState(load.offers, userId, load.budget);
            const reservationPending = load.isNegotiable === false && Boolean(load.offers?.some((offer) =>
              offer.request_type === 'reservation_request'
                && offer.status === 'pending'
                && Number(offer.created_by_user_id) === Number(userId)
            ));
            const hasBudget = Boolean(load.budget && load.budget > 0);
            const actionLabel = userId != null && load.customerUserId === userId
              ? u('offers.view', 'View offers')
              : reservationPending
              ? u('reservation.pending', 'Waiting for customer confirmation')
              : ownerMode || (userId != null && load.customerUserId === userId)
              ? u('offers.view', 'View offers')
              : load.isNegotiable === false
              ? (hasBudget ? `${u('reservation.requestShort', 'Request reservation')} · ${load.price}` : u('reservation.requestShort', 'Request reservation'))
              : getOfferLabel(u, bidState, offerCurrency);
            const pickup = getPickupDisplay(load.pickup, lang);
            const deliveryCountryCode = getCountryCode(load.delivery);
            const isStorage = Boolean(load.forStorage || load.transportType === 'warehouse');
            const TransportIcon = load.transportType === 'air' ? Plane : load.transportType === 'sea' ? Ship : load.transportType === 'rail' ? Train : Truck;

            return (
              <tr
                key={load.id}
                onClick={() => onOpenDetails(load)}
                className="group cursor-pointer border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
              >
                <td>
                  <span className="font-mono text-xs font-bold text-primary">{load.trackingNumber || '—'}</span>
                </td>
                {!storageMode && <>
                <td>
                  <div className="flex items-center gap-2">
                    <LoadLocationFlag countryCode={pickup.countryCode} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-700 dark:text-slate-200">{pickup.label}</p>
                      <p className="whitespace-nowrap text-xs text-slate-400">{formatShortDate(load.date)}</p>
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap text-slate-500 dark:text-slate-400">
                  {!isStorage && <span title={load.transportType || 'road'} className="mr-1.5 inline-flex h-6 w-6 align-middle items-center justify-center rounded-lg bg-slate-50 dark:bg-slate-800">{load.transportType === 'air' ? <Plane className="h-3.5 w-3.5 text-sky-500" /> : load.transportType === 'sea' ? <Ship className="h-3.5 w-3.5 text-cyan-600" /> : load.transportType === 'rail' ? <Train className="h-3.5 w-3.5 text-amber-500" /> : <Truck className="h-3.5 w-3.5 text-primary" />}</span>}
                  {/* A storage request is one location, not a route - a distance from it to itself
                      would just read as a misleading 0 km. */}
                  {isStorage || !pickup.hasLocation ? '—' : `${estimateLoadDistanceKm(load.pickup, load.delivery)} km`}
                </td>
                </>}
                <td>
                  <div className="flex items-center gap-2">
                    {deliveryCountryCode && (
                      <img src={countryFlagUrl(deliveryCountryCode)} alt="" className="h-3 w-[18px] shrink-0 rounded-sm object-cover" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-700 dark:text-slate-200">
                        {load.delivery}
                        {isStorage && load.storageRadiusKm ? ` · +${load.storageRadiusKm} km` : ''}
                      </p>
                      <p className="whitespace-nowrap text-xs text-slate-400">{isStorage ? formatShortDate(load.storageStartDate) : formatShortDate(load.eta)}</p>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    <Handshake className="h-3 w-3 shrink-0" />
                    {load.isNegotiable === false
                      ? u('postLoadModal.termsFixed', 'Fixed price')
                      : u('postLoadModal.termsNegotiable', 'Negotiable')}
                  </span>
                </td>
                <td className="whitespace-nowrap font-bold text-slate-900 dark:text-white">{load.price}</td>
                <td>
                  <p className="max-w-48 truncate font-medium text-slate-600 dark:text-slate-300" title={load.shipperName || load.author}>{load.shipperName || load.author}</p>
                  <p className="flex items-center gap-1 text-xs font-bold text-slate-500 dark:text-slate-400">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {Number(load.providerRating || 0).toFixed(1)}
                  </p>
                </td>
                <td>
                  <LoadCategoryBadges items={load.hsCodes} catalog={tariffCategories} lang={lang} inTable />
                </td>
                <td className="whitespace-nowrap text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <TransportIcon className="h-3.5 w-3.5 text-primary" />
                    {load.truckType || '—'}
                  </span>
                </td>
                <td className="whitespace-nowrap text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Scale className="h-3.5 w-3.5 text-slate-400" />
                    {load.weight} kg
                  </span>
                </td>
                <td>
                  {(() => {
                    const PaymentIcon = getPaymentIcon(load.paymentTerms);
                    const label = trPaymentTerms(lang, load.paymentTerms);
                    return (
                      <span
                        title={label}
                        className={cn(
                          'inline-flex w-32 items-center justify-start gap-1.5 text-[11px] font-bold uppercase tracking-wider',
                          toTextTone(getPaymentTone(load.paymentTerms))
                        )}
                      >
                        <PaymentIcon className="h-3 w-3 shrink-0" />
                        <span className="min-w-0 truncate">{label}</span>
                      </span>
                    );
                  })()}
                </td>
                <td>
                  {(() => {
                    const UrgencyIcon = getUrgencyIcon(load.urgency || 'Standard');
                    const label = load.urgency === 'Express' ? u('feed.urgency.express', 'Express') : u('feed.urgency.standard', 'Standard');
                    return (
                      <span
                        className={cn(
                          'inline-flex w-24 items-center justify-start gap-1.5 text-[11px] font-bold uppercase tracking-wider',
                          toTextTone(getUrgencyTone(load.urgency || 'Standard'))
                        )}
                      >
                        <UrgencyIcon className="h-3 w-3 shrink-0" />
                        {label}
                      </span>
                    );
                  })()}
                </td>
                <td
                  className={cn(
                    'sticky right-0 z-[1] bg-white text-right dark:bg-slate-900',
                    'shadow-[-8px_0_12px_-8px_rgba(15,23,42,0.12)] dark:shadow-[-8px_0_12px_-8px_rgba(0,0,0,0.45)]',
                    'group-hover:bg-slate-50 dark:group-hover:bg-slate-800'
                  )}
                >
                  <Button
                    size="sm"
                    variant="primary"
                    title={actionLabel}
                    aria-label={actionLabel}
                    className="size-9 rounded-lg px-1.5 sm:h-auto sm:w-full sm:min-w-max sm:px-2"
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpenDetails(load);
                    }}
                  >
                    <ChevronRight className="size-4 sm:hidden" aria-hidden="true" />
                    <span className="hidden whitespace-nowrap leading-4 tracking-tight sm:block">{actionLabel}</span>
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </DataTable>
      </div>
    </div>
  );
};
