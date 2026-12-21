import { useWorkspace } from '../workspace/useWorkspace';
import { isCompanyOperationsRole } from '../../lib/roles';
import { HeaderButton } from '../ui/HeaderButton';
import { SegmentedControl } from '../ui/SegmentedControl';
import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, ZoomControl, useMap } from 'react-leaflet';
import {
  BriefcaseBusiness, Building2, CalendarDays, ChevronRight, Coins, Filter, LayoutGrid, List, LocateFixed,
  Map as MapIcon, Package as PackageIcon, Plane, Search, Ship, Table2, Train, Trash2,
  Truck, UserRound, Warehouse, X,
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
import { Card } from '../ui/Card';
import { TrackingFilters } from '../tracking/TrackingFilters';
import { useTrackingFilters } from '../tracking/useTrackingFilters';
import { TrackingLoadsTable } from '../tracking/TrackingLoadsTable';
import { TrackingLocation } from '../tracking/TrackingLocation';
import { FleetToursBoard } from '../fleet/FleetToursBoard';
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

const TrackingCardsSkeleton = ({ layout }: { layout: TrackingLayoutMode }) => (
  <div className={cn('mt-3 animate-pulse gap-3', layout === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3' : 'flex flex-col')}>
    {Array.from({ length: 6 }, (_, index) => <div key={index} className="min-h-52 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"><div className="flex justify-between"><div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-700" /><div className="h-6 w-24 rounded-full bg-slate-100 dark:bg-slate-800" /></div><div className="mt-5 h-5 w-2/3 rounded bg-slate-200 dark:bg-slate-700" /><div className="mt-5 grid grid-cols-2 gap-3"><div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-800" /><div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-800" /></div><div className="mt-5 h-14 rounded-xl bg-slate-100 dark:bg-slate-800" /></div>)}
  </div>
);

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
  const section = navigation ? navigation.tours ? 'tours' : 'loads' : localSection;
  const setSection = (value: 'loads' | 'tours') => navigation ? navigation.setTours(value === 'tours') : setLocalSection(value);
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
  const loadsResult = useApiList(api.loads.list, {
    ...trackingScope,
    per_page: 500,
    status: statusFilter === 'all' || (hideFinishedStatus && statusFilter === 'Received') ? undefined : statusFilter.toLowerCase().replaceAll(' ', '_'),
    statuses: hideFinishedStatus && statusFilter === 'Received' ? 'received,finished' : undefined,
    sort: 'date_desc',
  });
  const statusCountsResult = useApiList(api.loads.trackingStatusCounts, trackingScope);
  // The tracking list only carries the workspace once the API ships that relation, so the checklists
  // are fetched on their own and matched by load — the badge works either way.
  const workspacesResult = useApiList(api.shipmentWorkspaces.list, { per_page: 200 });
  useEffect(()=>{let active=true;void api.transportOrders.sync().then(()=>{if(active){void loadsResult.refresh();void statusCountsResult.refresh();void workspacesResult.refresh();}}).catch(()=>{});return()=>{active=false;};},[]);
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

  const filterLabel = filtersOpen ? u('tracking.hideFilters', 'Hide filters') : u('tracking.showFilters', 'Show filters');
  const clearLabel = u('tracking.clearFilters', 'Clear filters');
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
    <SegmentedControl<typeof section>
      label={`${t('Tereti')} / ${t('Dnevne ture')}`}
      value={section}
      onChange={setSection}
      options={[{ value: 'loads', label: t('Tereti') }, { value: 'tours', label: t('Dnevne ture') }]}
    />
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

  if (section === 'tours') return <><FleetToursBoard lang={lang} layout={layout}
    toolbar={layoutControls} onOpenLoad={setOpenLoadId}
  />{openLoadId && <LoadDetailsModal loadId={openLoadId} lang={lang} role={role} userId={userId}
    onClose={() => setOpenLoadId(null)} onOpenCrm={onOpenCrm} />}</>;

  return (
    <div className={cn(layout === 'map' ? 'h-full' : 'space-y-3')}>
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
            <Card
              contentClassName="p-0"
              className={cn(
                'overflow-visible shadow-none',
                isMap && 'pointer-events-auto border-white/60 bg-white/25 shadow-md shadow-slate-900/10 backdrop-blur-md dark:border-white/10 dark:bg-slate-900/25',
              )}
            >
              <div className="@container flex flex-wrap items-center gap-2 px-3 py-2">
                <div className="relative min-w-0 flex-1 sm:min-w-44 sm:max-w-80">
                  <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={u('tracking.searchPlaceholder', 'Search shipment number, booking ref...')} className={cn('h-9 w-full rounded-lg border bg-white pl-9 pr-3 text-xs outline-none focus:border-primary dark:bg-slate-950 dark:text-white', layout === 'map' ? 'border-slate-200/50 dark:border-slate-700/40' : 'border-slate-200 dark:border-slate-700')} />
                </div>
                {activeFilters.length > 0 ? (
                  <div
                    role="group"
                    aria-label={u('tracking.activeFilters', 'Active filters')}
                    className="order-last flex h-9 min-w-0 basis-full items-center gap-2 rounded-xl bg-slate-50 px-2 dark:bg-slate-950/60 @min-[66rem]:order-none @min-[66rem]:ml-auto @min-[66rem]:max-w-fit @min-[66rem]:flex-[1_1_14rem]"
                  >
                    <span className="shrink-0 text-[10px] font-bold text-slate-500">{u('tracking.activeFilters', 'Active filters')}:</span>
                    <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto [scrollbar-width:thin]">
                      {activeFilters.map(filter => (
                        <button
                          key={filter.key}
                          type="button"
                          onClick={filter.clear}
                          className="flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-600 hover:bg-sky-100 dark:bg-sky-950/30 dark:text-sky-300"
                        >
                          {filter.label}<X className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={clearFilters}
                      aria-label={clearLabel}
                      title={clearLabel}
                      className="flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-100 dark:bg-rose-950/30 dark:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" />{clearLabel}
                    </button>
                  </div>
                ) : (
                  <span className="ml-auto hidden h-9 items-center rounded-xl bg-slate-50 px-3 text-[10px] font-bold text-slate-400 dark:bg-slate-950/60 @min-[55rem]:flex">
                    {u('tracking.noActiveFilters', 'No active filters')}
                  </span>
                )}
                <HeaderButton
                  variant="outline"
                  onClick={() => setFiltersOpen(open => !open)}
                  aria-expanded={filtersOpen}
                  aria-label={filterLabel}
                  title={filterLabel}
                  className="ml-auto max-sm:w-9 max-sm:px-0 @min-[66rem]:ml-0"
                >
                  <Filter /><span className="hidden sm:inline">{filterLabel}</span>
                </HeaderButton>
                {layoutControls}
              </div>
            </Card>
            {filtersOpen && (
              <TrackingFilters lang={lang} filters={filters} update={update} onClear={clearFilters} />
            )}

        {layout === 'table' && <TrackingLoadsTable lang={lang} rows={packages} loading={loadsResult.loading} onOpen={setOpenLoadId} />}
        {(layout === 'list' || layout === 'grid') && (loadsResult.loading ? <TrackingCardsSkeleton layout={layout} /> : <div className={cn(
          'mt-3',
          layout === 'list'
            ? 'space-y-3'
            : 'grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3'
        )}>
          {packages.map(pkg => (
            <button
              key={pkg.id}
              onClick={() => setOpenLoadId(pkg.id)}
              className="h-full w-full cursor-pointer rounded-2xl border border-slate-200 bg-white p-3 text-left transition-all hover:border-primary dark:border-slate-800 dark:bg-slate-900 dark:hover:border-primary"
            >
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
              <div className={cn("mt-3 grid min-w-0 items-center gap-2", pkg.transportType === 'warehouse' ? "grid-cols-1" : "grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]")}>
                {pkg.transportType !== 'warehouse' && <>
                <div className="flex min-w-0 items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-300">
                  <TrackingLocation lang={lang} city={pkg.origin} countryCode={pkg.originCountryCode} className="text-xs font-bold" />
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                </>}
                <div className="flex min-w-0 items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
                  <TrackingLocation lang={lang} city={pkg.destination} countryCode={pkg.destinationCountryCode} className="text-xs font-bold" />
                </div>
              </div>
              <div className={cn('mt-3 grid gap-2 border-t border-slate-100 pt-3 dark:border-slate-800', pkg.transportType !== 'warehouse' && 'sm:grid-cols-3')}>
                <div className="flex min-w-0 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-950">
                  <Building2 className="h-4 w-4 shrink-0 text-primary" />
                  <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{pkg.transportType === 'warehouse' ? u('tracking.warehouseOperator', 'Warehouse operator') : u('tracking.carrier', 'Carrier')}</p><p className="truncate text-xs font-bold text-slate-700 dark:text-slate-200">{pkg.carrier || '—'}</p></div>
                </div>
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
                      <div key={tile.label} className="flex min-w-0 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-950">
                        <tile.icon className={cn('h-4 w-4 shrink-0', tile.tone)} />
                        <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{tile.label}</p><p className="truncate text-xs font-bold text-slate-700 dark:text-slate-200" title={tile.value || undefined}>{tile.value || '—'}</p></div>
                      </div>
                    ))}
                  </>;
                })()}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                  <div className="flex min-w-0 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-950">
                    <Coins className="h-4 w-4 shrink-0 text-emerald-500" />
                    <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{u('Amount', 'Amount')}</p><p className="truncate text-xs font-bold text-slate-700 dark:text-slate-200">{pkg.totalAmount || '—'}</p></div>
                  </div>
                  <div className="flex min-w-0 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-950">
                    <CalendarDays className="h-4 w-4 shrink-0 text-violet-500" />
                    <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{u('tracking.transit', 'Transit')}</p><p className="truncate text-xs font-bold text-slate-700 dark:text-slate-200">{pkg.transitDays ? `${pkg.transitDays} ${u('tracking.days', 'days')}` : u('tracking.notScheduled', 'Not scheduled')}</p></div>
                  </div>
              </div>
            </button>
          ))}
          {packages.length === 0 && (
            <div className={cn(
              'rounded-2xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500 dark:border-slate-800',
              layout === 'grid' && 'md:col-span-2 xl:col-span-3'
            )}>
              {u('tracking.noPackagesFound', 'No tracking items found for this filter.')}
            </div>
          )}
        </div>)}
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
