import { useWorkspace } from '../workspace/useWorkspace';
import { isCompanyOperationsRole } from '../../lib/roles';
import { HeaderButton } from '../ui/HeaderButton';
import { SegmentedControl } from '../ui/SegmentedControl';
import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, ZoomControl, useMap } from 'react-leaflet';
import {
  BriefcaseBusiness, Building2, CalendarDays, Coins, LayoutGrid, List, LocateFixed,
  Map as MapIcon, Package as PackageIcon, Plane, Ship, Table2, Train,
  Truck, UserRound, Warehouse,
} from 'lucide-react';
import { Language, Package as PackageData, Role } from '../../types';
import { api } from '../../services/api';
import { useApiList } from '../../hooks/useApiList';
import { ui, trPackageStatus } from '../../i18n';
import { cn } from '../../lib/cn';
import { mapLoadToPackage } from '../../lib/loadDetails';
import { checklistTransportSummary, countPendingActions } from '../../lib/shipmentChecklist';
import { LOAD_STATUS_OPTIONS, LoadStatusIcon } from '../load/LoadStatusPicker';
import { LoadDetailsModal } from '../tracking/LoadDetailsModal';
import { TrackingMapCard } from '../tracking/TrackingMapCard';
import { FilterPillRow } from '../ui/FilterPillRow';
import { VehicleTrackingMap, vehicleMapCopy } from '../tracking/VehicleTrackingMap';
import { trackingMarkerIcon } from '../tracking/trackingMapMarker';
import { TrackingCard, TrackingCards, TrackingMetric, TrackingRoute } from '../tracking/TrackingResults';
import { TrackingToolbar } from '../tracking/TrackingToolbar';
import { PageHeader } from '../ui/PageHeader';
import { TrackingFilters } from '../tracking/TrackingFilters';
import { useTrackingFilters } from '../tracking/useTrackingFilters';
import { TrackingLoadsTable } from '../tracking/TrackingLoadsTable';
import { TrackingLocation } from '../tracking/TrackingLocation';
import { trackingNavItem } from '../tracking/trackingNavItem';
import type { FleetTrackingMode } from '../../lib/fleetTracking';
import { FleetToursBoard } from '../fleet/FleetToursBoard';
import { useFleetScope } from '../fleet/FleetOperationsPanel';
import { TourImportAction } from '../fleet/TourImportAction';
import { fleetCopy } from '../fleet/fleetCopy';

type TrackingStatusFilter = PackageData['status'] | 'all';
export type TrackingLayoutMode = 'table' | 'list' | 'grid' | 'map';

export const DEFAULT_TRACKING_LAYOUT: TrackingLayoutMode = 'table';

const BASE_TRACKING_STATUS_FILTERS = LOAD_STATUS_OPTIONS
  .map(([, status]) => status)
  .filter((status) => status !== 'Posted');

const statusCardColors = (status: TrackingStatusFilter) => {
  switch (status) {
    case 'Opened': return 'border-cyan-400 text-cyan-600 dark:text-cyan-300';
    case 'In delivery': return 'border-amber-400 text-amber-600 dark:text-amber-300';
    case 'Received': return 'border-violet-500 text-violet-600 dark:text-violet-300';
    case 'Finished': return 'border-emerald-500 text-emerald-600 dark:text-emerald-300';
    case 'Pending': return 'border-orange-400 text-orange-600 dark:text-orange-300';
    case 'Cancelled': return 'border-rose-500 text-rose-600 dark:text-rose-300';
    default: return undefined;
  }
};

const statusBadgeColors = (status: PackageData['status']) => {
  switch (status) {
    case 'Opened': return 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300';
    case 'In delivery': return 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300';
    case 'Received': return 'bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300';
    case 'Finished': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300';
    case 'Cancelled': return 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300';
    default: return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
};

const TrackingMapBounds = ({ points }: { points: [number, number][] }) => {
  const map = useMap();

  useEffect(() => {
    if (!points.length) return undefined;
    // Switching into map layout mounts this while the container is still being laid out, so
    // Leaflet would solve the zoom against a stale (smaller) size and land far too close once
    // the real size lands. Re-measure first, and fit again after the layout settles.
    const fit = () => {
      map.invalidateSize();
      map.fitBounds(L.latLngBounds(points), { padding: [60, 60], maxZoom: 6, animate: false });
    };
    const raf = requestAnimationFrame(fit);
    const timer = window.setTimeout(fit, 300);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [map, points]);

  return null;
};

const TrackingMapAutoResize = () => {
  const map = useMap();

  useEffect(() => {
    const raf = requestAnimationFrame(() => map.invalidateSize());
    const timer = window.setTimeout(() => map.invalidateSize(), 250);
    const handleResize = () => map.invalidateSize();
    window.addEventListener('resize', handleResize);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('resize', handleResize);
    };
  }, [map]);

  return null;
};

type TrackingViewProps = {
  lang: Language;
  role: Role;
  userId?: number;
  companyIds?: number[];
  navigation?: {
    mode?: FleetTrackingMode;
    layout: TrackingLayoutMode;
    setLayout: (mode: TrackingLayoutMode) => void;
    tours: boolean;
    setTours: (tours: boolean) => void;
    loadId: string | null;
    setLoadId: (id: string | null) => void;
  };
  onLayoutModeChange?: (mode: TrackingLayoutMode) => void;
  /** Opens PostLoadModal in edit mode for a load. Owned by the app shell, which is where it lives. */
  onEditLoad?: (loadId: string) => void;
  onOpenCrm?: (company: number, id: number) => void;
  // Sidebar entries (Global Tracking / Map) drop the user straight into a layout. The nonce lets
  // the same mode be re-requested - clicking "Map" again after switching to grid must still work.
  requestedLayout?: TrackingLayoutMode;
  requestedLayoutNonce?: number;
};

export const TrackingView = ({ lang, role, userId, companyIds = [], navigation, onLayoutModeChange, requestedLayout, requestedLayoutNonce, onEditLoad, onOpenCrm }: TrackingViewProps) => {
  const [localSection, setLocalSection] = useState<'loads' | 'tours'>('loads');
  const trackingMode = navigation?.mode ?? 'both';
  const section = trackingMode !== 'both' ? trackingMode : navigation ? navigation.tours ? 'tours' : 'loads' : localSection;
  const fleet = useFleetScope(trackingMode !== 'loads');
  const showLoads = trackingMode !== 'tours';
  const page = trackingNavItem(lang, role);
  const [tourDate, setTourDate] = useState<string>();
  const setSection = (value: 'loads' | 'tours', date?: string) => {
    setTourDate(date);
    if (navigation) navigation.setTours(value === 'tours');
    else setLocalSection(value);
  };
  const t = fleetCopy(lang);
  useEffect(() => { if (requestedLayout) setLocalSection('loads'); }, [requestedLayout, requestedLayoutNonce]);
  const hideFinishedStatus = role === 'user' || (role === 'driver' && companyIds.length === 0);
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const trackingStatusFilters = useMemo(
    () => hideFinishedStatus ? BASE_TRACKING_STATUS_FILTERS.filter((status) => status !== 'Finished') : BASE_TRACKING_STATUS_FILTERS,
    [hideFinishedStatus],
  );
  const mapRef = useRef<L.Map | null>(null);
  const [localLoadId, setLocalLoadId] = useState<string | null>(null);
  const openLoadId = navigation ? navigation.loadId : localLoadId;
  const setOpenLoadId = navigation?.setLoadId ?? setLocalLoadId;
  const [mapSelectedId, setMapSelectedId] = useState<string | null>(null);
  const [mapMode, setMapMode] = useState<'loads' | 'vehicles'>('loads');
  const [mapCardPoint, setMapCardPoint] = useState<L.Point | null>(null);
  const {
    query, setQuery, statusFilter, setStatusFilter, filters, update,
    clearFilters, activeFilters, trackingFilterParams,
  } = useTrackingFilters(lang, role);
  const [filtersOpen, setFiltersOpen] = useState(requestedLayout !== 'map');
  const [localLayout, setLocalLayout] = useState<TrackingLayoutMode>(requestedLayout ?? DEFAULT_TRACKING_LAYOUT);
  const layout = navigation?.layout ?? localLayout;
  const setLayout = navigation?.setLayout ?? setLocalLayout;
  const isMap = layout === 'map';
  useEffect(() => {
    setFiltersOpen(!isMap);
    if (!isMap) setMapSelectedId(null);
  }, [isMap]);

  useEffect(() => {
    onLayoutModeChange?.(layout);
  }, [layout, onLayoutModeChange]);

  useEffect(() => {
    if (requestedLayout) setLocalLayout(requestedLayout);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nonce is the trigger, mode is the payload
  }, [requestedLayout, requestedLayoutNonce]);

  const { workspaceId } = useWorkspace();
  const trackingScope = isCompanyOperationsRole(role) || role === 'warehouse' || role === 'finance'
    ? { ...trackingFilterParams, business_workspace_id: workspaceId }
    : trackingFilterParams;
  const loadsResult = useApiList(showLoads ? api.loads.list : null, {
    ...trackingScope,
    per_page: 500,
    status: statusFilter === 'all' || (hideFinishedStatus && statusFilter === 'Received') ? undefined : statusFilter.toLowerCase().replaceAll(' ', '_'),
    statuses: hideFinishedStatus && statusFilter === 'Received' ? 'received,finished' : undefined,
    sort: 'date_desc',
  });
  const statusCountsResult = useApiList(showLoads ? api.loads.trackingStatusCounts : null, trackingScope);
  // The tracking list only carries the workspace once the API ships that relation, so the checklists
  // are fetched on their own and matched by load — the badge works either way.
  const workspacesResult = useApiList(showLoads ? api.shipmentWorkspaces.list : null, { per_page: 200 });
  useEffect(() => {
    if (!showLoads) return;
    let active = true;
    void api.transportOrders.sync().then(() => {
      if (!active) return;
      void loadsResult.refresh();
      void statusCountsResult.refresh();
      void workspacesResult.refresh();
    }).catch(() => {});
    return () => { active = false; };
  }, [showLoads]);
  const packages = useMemo<PackageData[]>(
    () => loadsResult.items.map((load) => {
      const pkg = mapLoadToPackage(load, lang);
      return hideFinishedStatus && pkg.status === 'Finished' ? { ...pkg, status: 'Received' as const } : pkg;
    }),
    [lang, loadsResult.items, hideFinishedStatus]
  );
  const trackingMapPoints = useMemo<[number, number][]>(
    () => packages.map((pkg) => pkg.currentLocation),
    [packages]
  );
  const mapSelectedPackage = useMemo(
    () => packages.find((pkg) => pkg.id === mapSelectedId),
    [packages, mapSelectedId]
  );
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapSelectedPackage || layout !== 'map') {
      setMapCardPoint(null);
      return undefined;
    }

    const updateCardPoint = () => {
      setMapCardPoint(map.latLngToContainerPoint(mapSelectedPackage.currentLocation));
    };
    updateCardPoint();
    map.on('move zoom resize', updateCardPoint);
    return () => {
      map.off('move zoom resize', updateCardPoint);
    };
  }, [layout, mapSelectedPackage]);
  const statusCounts = useMemo(() => {
    const counts = Object.fromEntries(trackingStatusFilters.map((status) => [status, 0])) as Record<TrackingStatusFilter, number>;
    statusCountsResult.items.forEach((row) => {
      const rawStatus = String(row.status || '').toLowerCase();
      const mapped = hideFinishedStatus && rawStatus === 'finished'
        ? 'Received'
        : trackingStatusFilters.find((status) => status.toLowerCase().replaceAll(' ', '_') === rawStatus);
      if (mapped) counts[mapped] = Number(counts[mapped] || 0) + Number(row.count || 0);
    });
    counts.all = trackingStatusFilters.reduce((sum, status) => sum + (counts[status] || 0), 0);
    return counts;
  }, [hideFinishedStatus, statusCountsResult.items, trackingStatusFilters]);

  const checklistByLoadId = useMemo(() => {
    const byLoad = new Map<string, Array<{ key?: unknown; status?: unknown; action_value?: unknown }>>();
    workspacesResult.items.forEach((workspace) => {
      const loadId = String(workspace.load_id || '');
      if (loadId && Array.isArray(workspace.operational_checklist)) {
        byLoad.set(loadId, workspace.operational_checklist as Array<{ key?: unknown; status?: unknown; action_value?: unknown }>);
      }
    });
    return byLoad;
  }, [workspacesResult.items]);

  // A booked shipment carries an operational checklist; the badge counts every task still open on
  // it, whichever side owes it — the shipment is not done until all of them are.
  const pendingActionsFor = (pkg: PackageData) =>
    countPendingActions(pkg.operationalChecklist ?? checklistByLoadId.get(pkg.id));

  const locateMe = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((position) => {
      mapRef.current?.flyTo([position.coords.latitude, position.coords.longitude], 13);
    });
  };

  const mapLabel = u('home.layout.map', 'Map');
  const mapLabels = vehicleMapCopy(lang);
  const mapSwitch = layout === 'map' && (
    <SegmentedControl<typeof mapMode>
      label={`${mapLabels.loads} / ${mapLabels.vehicles}`}
      value={mapMode}
      onChange={mode => { setMapMode(mode); setMapSelectedId(null); }}
      options={[
        { value: 'loads', icon: PackageIcon, label: mapLabels.loads },
        { value: 'vehicles', icon: Truck, label: mapLabels.vehicles },
      ]}
    />
  );
  const layoutControls = <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5 max-sm:w-full max-sm:justify-between">
    <HeaderButton className="max-sm:w-9 max-sm:px-0" aria-label={mapLabel} title={mapLabel}
      variant="outline" aria-pressed={layout === 'map'} onClick={() => setLayout('map')}>
      <MapIcon /><span className="hidden sm:inline">{mapLabel}</span>
    </HeaderButton>
    {trackingMode === 'both' && <SegmentedControl<typeof section>
      label={`${t('Tereti')} / ${t('Dnevne ture')}`}
      value={section}
      onChange={setSection}
      options={[{ value: 'loads', label: t('Tereti') }, { value: 'tours', label: t('Dnevne ture') }]}
    />}
    <SegmentedControl<TrackingLayoutMode>
      iconOnly
      label={u('home.layout.label', 'Layout')}
      value={layout}
      onChange={setLayout}
      options={[
        { value: 'table', icon: Table2, label: t('Tabela') },
        { value: 'list', icon: List, label: u('home.layout.list', 'List') },
        { value: 'grid', icon: LayoutGrid, label: u('home.layout.grid', 'Grid') },
      ]}
    />
  </div>;

  if (section === 'tours') return <><FleetToursBoard lang={lang} navItem={page} scope={fleet} initialDate={tourDate} layout={layout}
    toolbar={layoutControls} onOpenLoad={setOpenLoadId}
  />{openLoadId && <LoadDetailsModal loadId={openLoadId} lang={lang} role={role} userId={userId}
    onClose={() => setOpenLoadId(null)} onOpenCrm={onOpenCrm} />}</>;

  return (
    <div className={cn(layout === 'map' ? 'h-full' : 'space-y-3')}>
      {!isMap && (
        <PageHeader
          icon={page.icon}
          title={page.label}
          subtitle={trackingMode === 'loads' ? t('Tereti') : t('Status tereta i dnevne ture')}
          actions={trackingMode !== 'loads' && <TourImportAction key={fleet.company} lang={lang} scope={fleet} onImported={date => setSection('tours', date)} />}
        />
      )}
      <div className={cn('w-full', layout === 'map' && 'h-full')}>
      {/* Sidebar List */}
      <div className={cn('w-full', layout === 'map' && 'h-full')}>
        <div className={cn('relative', layout === 'map' && 'h-full min-h-0 overflow-hidden')}>
          {layout === 'map' && mapMode === 'loads' && (
            <div className="absolute inset-0 z-0">
              <MapContainer ref={mapRef} key="tracking-map" center={[48.5, 14.8]} zoom={5} zoomControl={false} className="h-full w-full">
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution="&copy; OpenStreetMap contributors"
                  subdomains={['a', 'b', 'c']}
                />
                <TrackingMapAutoResize />
                <TrackingMapBounds points={trackingMapPoints} />
                <ZoomControl position="bottomright" />
                {packages.map((pkg) => (
                  <Marker
                    key={pkg.id}
                    position={pkg.currentLocation}
                    icon={trackingMarkerIcon(pkg.transportType || 'road', pkg.status)}
                    eventHandlers={{ click: () => {
                      setMapSelectedId(pkg.id);
                      mapRef.current?.panInside(L.latLng(pkg.currentLocation), {
                        paddingTopLeft: [140, 260],
                        paddingBottomRight: [140, 70],
                      });
                    } }}
                  />
                ))}
              </MapContainer>

              {/* Keep the card outside Leaflet's panes so it stays above the filter overlay, but
                  position it from the selected marker's live container point. */}
              {mapSelectedPackage && mapCardPoint && (
                <div
                  className="pointer-events-auto absolute z-30 -translate-x-1/2 -translate-y-full pb-3 after:absolute after:bottom-1 after:left-1/2 after:h-4 after:w-4 after:-translate-x-1/2 after:rotate-45 after:border-b after:border-r after:border-slate-200 after:bg-white dark:after:border-white/10 dark:after:bg-slate-950"
                  style={{ left: mapCardPoint.x, top: mapCardPoint.y }}
                >
                  <TrackingMapCard
                    pkg={mapSelectedPackage}
                    lang={lang}
                    onOpenDetails={() => { setOpenLoadId(mapSelectedPackage.id); setMapSelectedId(null); }}
                    onClose={() => setMapSelectedId(null)}
                  />
                </div>
              )}
              <button
                type="button"
                onClick={locateMe}
                title={u('tracking.locateMe', 'Locate me')}
                aria-label={u('tracking.locateMe', 'Locate me')}
                className="absolute bottom-[120px] right-2.5 z-[1000] flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border-2 border-black/20 bg-white text-slate-700 shadow hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
              >
                <LocateFixed className="h-4 w-4" />
              </button>
            </div>
          )}

          {layout === 'map' && mapMode === 'vehicles' ? (
            <VehicleTrackingMap
              lang={lang}
              role={role}
              userId={userId}
              companyIds={companyIds}
              onOpenLoad={setOpenLoadId}
              mapSwitch={mapSwitch}
              layoutControls={layoutControls}
            />
          ) : (
          <div className={isMap ? 'pointer-events-none absolute inset-x-0 top-0 z-10 space-y-1 p-3 sm:p-4' : 'space-y-3'}>
            <FilterPillRow
              mapSwitch={mapSwitch}
              items={(['all', ...trackingStatusFilters] as const).map(status => ({
                id: status,
                label: status === 'all' ? u('history.filter.all', 'All') : trPackageStatus(lang, status),
                icon: status === 'all' ? <LayoutGrid /> : <LoadStatusIcon status={status} />,
                count: statusCounts[status],
                tone: statusCardColors(status),
                active: statusFilter === status,
                onClick: () => setStatusFilter(status),
              }))}
            />
            <TrackingToolbar lang={lang} isMap={isMap} query={query} setQuery={setQuery}
              placeholder={u('tracking.searchPlaceholder', 'Search shipment number, booking ref...')}
              filtersOpen={filtersOpen} toggleFilters={() => setFiltersOpen(open => !open)}
              activeFilters={activeFilters} clearFilters={clearFilters} layoutControls={layoutControls} />
            {filtersOpen && (
              <TrackingFilters lang={lang} filters={filters} update={update} onClear={clearFilters} />
            )}

        {layout === 'table' && <TrackingLoadsTable lang={lang} rows={packages} loading={loadsResult.loading} onOpen={setOpenLoadId} />}
        {(layout === 'list' || layout === 'grid') && (
          <TrackingCards layout={layout} loading={loadsResult.loading}
            empty={!packages.length ? u('tracking.noPackagesFound', 'No tracking items found for this filter.') : undefined}>
          {packages.map(pkg => (
            <TrackingCard key={pkg.id} onOpen={() => setOpenLoadId(pkg.id)}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="min-w-0 truncate font-mono text-sm font-bold text-primary">{pkg.trackingNumber}</span>
                  {pendingActionsFor(pkg) > 0 && (
                    <span
                      title={u('shipmentDetails.actionsNeeded', 'Actions needed')}
                      className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-black text-white"
                    >
                      {pendingActionsFor(pkg)}
                    </span>
                  )}
                </span>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {pkg.transportType === 'warehouse' ? (
                      <Warehouse className="h-3 w-3" />
                    ) : pkg.transportType === 'air' ? (
                      <Plane className="h-3 w-3" />
                    ) : pkg.transportType === 'sea' ? (
                      <Ship className="h-3 w-3" />
                    ) : pkg.transportType === 'rail' ? (
                      <Train className="h-3 w-3" />
                    ) : (
                      <Truck className="h-3 w-3" />
                    )}
                    {pkg.transportType === 'warehouse'
                      ? u('postLoadModal.warehouse', 'Warehouse')
                      : pkg.transportType === 'air'
                      ? u('postLoadModal.transport.air', 'Air')
                      : pkg.transportType === 'sea'
                        ? u('postLoadModal.transport.sea', 'Sea')
                        : pkg.transportType === 'rail'
                          ? u('postLoadModal.transport.rail', 'Rail')
                          : u('postLoadModal.transport.road', 'Road')}
                    {pkg.cargoType ? ` · ${pkg.cargoType}` : ''}
                  </span>
                  <span className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                    statusBadgeColors(pkg.status)
                  )}>
                    <LoadStatusIcon status={pkg.status} className="h-3 w-3" />
                    {trPackageStatus(lang, pkg.status)}
                  </span>
                </div>
              </div>
              <p title={pkg.recipient || undefined} className="truncate font-bold dark:text-white">{pkg.recipient || '—'}</p>
              <p className="mt-1 truncate text-[11px] font-semibold text-slate-400">
                {u('tracking.bookingReference', 'Booking reference')}: {pkg.bookingReference || '—'}
              </p>
              {pkg.description && (
                <p className="mt-2 line-clamp-1 text-sm font-medium text-slate-600 dark:text-slate-300">
                  {pkg.description}
                </p>
              )}
              <TrackingRoute
                from={pkg.transportType !== 'warehouse' && <TrackingLocation lang={lang} city={pkg.origin} countryCode={pkg.originCountryCode} className="text-xs font-bold" />}
                to={<TrackingLocation lang={lang} city={pkg.destination} countryCode={pkg.destinationCountryCode} className="text-xs font-bold" />}
              />
              <div className={cn('mt-3 grid gap-2 border-t border-slate-100 pt-3 dark:border-slate-800', pkg.transportType !== 'warehouse' && 'sm:grid-cols-3')}>
                <TrackingMetric icon={Building2} tone="text-primary" value={pkg.carrier}
                  label={pkg.transportType === 'warehouse' ? u('tracking.warehouseOperator', 'Warehouse operator') : u('tracking.carrier', 'Carrier')} />
                {pkg.transportType !== 'warehouse' && (() => {
                  // Air and sea are flown or sailed by an agent's aircraft or vessel;
                  // only road and rail have a driver and a vehicle to show.
                  const summary = checklistTransportSummary(pkg.operationalChecklist ?? checklistByLoadId.get(pkg.id), pkg.transportType);
                  const byAir = pkg.transportType === 'air';
                  const [left, right] = summary
                    ? [
                      { icon: BriefcaseBusiness, tone: 'text-sky-500', label: u('tracking.agent', 'Agent'), value: summary.agent },
                      byAir
                        ? { icon: Plane, tone: 'text-violet-500', label: u('tracking.aircraft', 'Aircraft'), value: summary.carrierId }
                        : { icon: Ship, tone: 'text-violet-500', label: u('tracking.vessel', 'Vessel'), value: summary.carrierId },
                    ]
                    : [
                      { icon: UserRound, tone: 'text-sky-500', label: u('tracking.driver', 'Driver'), value: pkg.assignedDriverName },
                      { icon: Truck, tone: 'text-violet-500', label: u('tracking.vehicle', 'Vehicle'), value: pkg.vehicleName },
                    ];
                  return <>
                    {[left, right].map((tile) => (
                      <TrackingMetric key={tile.label} {...tile} />
                    ))}
                  </>;
                })()}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <TrackingMetric icon={Coins} tone="text-emerald-500" label={u('Amount', 'Amount')} value={pkg.totalAmount} />
                <TrackingMetric icon={CalendarDays} tone="text-violet-500" label={u('tracking.transit', 'Transit')}
                  value={pkg.transitDays ? `${pkg.transitDays} ${u('tracking.days', 'days')}` : u('tracking.notScheduled', 'Not scheduled')} />
              </div>
            </TrackingCard>
          ))}
          </TrackingCards>
        )}
          </div>
          )}
        </div>
      </div>

      {openLoadId && (
        <LoadDetailsModal
          loadId={openLoadId}
          lang={lang}
          role={role}
          userId={userId}
          companyIds={companyIds}
          onOpenCrm={onOpenCrm}
          onEditLoad={onEditLoad ? (loadId) => { setOpenLoadId(null); onEditLoad(loadId); } : undefined}
          onClose={() => setOpenLoadId(null)}
          onChanged={() => {
            void loadsResult.refresh();
            void statusCountsResult.refresh();
          }}
        />
      )}
      </div>
    </div>
  );
};
