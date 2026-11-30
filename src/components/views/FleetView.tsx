import { registryLabel } from '../fleet/vehicleRegistry';
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Plus,
  Truck,
  Plane,
  Ship,
  CheckCircle2,
  Settings,
  BarChart3,
  ShieldCheck,
  ChevronRight,
  Map as MapIcon,
  Gauge,
  FileArchive,
  FileText,
  Download,
  Trash2,
  Building2,
  Handshake,
  CalendarClock,
  ShieldAlert,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Area, Line, PieChart, Pie, Cell, Legend } from 'recharts';
import { Language, Role } from '../../types';
import { isCompanyOperationsRole } from '../../lib/roles';
import { ui, trFuelType, trVehicleStatus } from '../../i18n';
import { cn } from '../../lib/cn';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { PageHeader } from '../ui/PageHeader';
import { DataTable } from '../ui/DataTable';
import { api } from '../../services/api';
import { RegisterVehicleModal } from '../modals/RegisterVehicleModal';
import { AddressMapModal } from '../maps/AddressMapModal';
import { ARCHIVE, DocumentUploadCard, formatDocumentSize } from './LoadDocumentsPanel';
import { documentTypeLabel, documentTypeTone } from './documentTypes';
import { IconSelect } from '../ui/IconSelect';
import { FleetWorkspace, type FleetOperationSection } from '../fleet/FleetWorkspace';
import { useFleetScope } from '../fleet/FleetOperationsPanel';
import { useFleetDepotOptions } from '../fleet/useFleetDepotOptions';
import { VehicleIllustration } from '../fleet/VehicleIllustration';
import { capacityUsedPercent, FleetCapacitySlider, type FleetLoadTotals } from '../fleet/FleetCapacitySlider';
import { SegmentedControl } from '../ui/SegmentedControl';
import { fleetCopy, statusKey } from '../fleet/fleetCopy';

type TransportType = 'truck' | 'aircraft' | 'ship';
type FleetSection = 'vehicles' | 'documents' | 'statistics' | FleetOperationSection;
const OPERATION_SECTIONS = ['handovers', 'obligations', 'damages', 'depots'] as const;
const isOperationSection = (value: FleetSection): value is FleetOperationSection =>
  OPERATION_SECTIONS.some(section => section === value);

type FleetVehicle = {
  id: string;
  transportType: TransportType;
  systemName: string;
  model: string;
  plate: string;
  status: 'Active' | 'Maintenance' | 'Idle';
  fuel: string;
  fuelType: string;
  trailer: string;
  tailLift: string;
  nextService: string;
  location: [number, number];
  category: string;
  bodyType: string;
  capacity: string;
  volume: string;
  configuration: string;
  capacityKg: number;
  volumeM3: number;
  ownershipType: string;
  companyId?: string;
  companyName?: string;
  /** Someone else's truck, listed because it is carrying one of this company's loads right now. */
  external?: boolean;
  source?: Record<string, unknown>;
};

/** The superadmin's company picker value for vehicles that belong to no company. */
const NO_COMPANY = 'none';

const INITIAL_VEHICLES: FleetVehicle[] = [
  {
    id: 'V1',
    transportType: 'truck',
    systemName: 'Sarajevo Sprinter',
    model: 'Mercedes Sprinter',
    plate: 'BA-123-XY',
    status: 'Active',
    fuel: '75%',
    fuelType: 'Diesel',
    trailer: 'No',
    tailLift: 'Yes',
    nextService: '12 May',
    location: [43.8563, 18.4131],
    category: 'Light trucks (up to 3.5t)',
    bodyType: 'Box truck',
    capacity: '3.5 t',
    volume: '20 m3',
    configuration: '4x2',
    capacityKg: 3500,
    volumeM3: 20,
    ownershipType: 'owned',
  },
  {
    id: 'V2',
    transportType: 'truck',
    systemName: 'Crafter Cold Line',
    model: 'Volkswagen Crafter',
    plate: 'DE-992-AB',
    status: 'Maintenance',
    fuel: '20%',
    fuelType: 'Diesel',
    trailer: 'Yes (1)',
    tailLift: 'No',
    nextService: 'Tomorrow',
    location: [43.8463, 18.4031],
    category: 'Medium trucks (3.5-12t)',
    bodyType: 'Refrigerated truck',
    capacity: '7.5 t',
    volume: '35 m3',
    configuration: '4x2',
    capacityKg: 7500,
    volumeM3: 35,
    ownershipType: 'owned',
  },
  {
    id: 'V3',
    transportType: 'truck',
    systemName: 'Daily Electric',
    model: 'Iveco Daily',
    plate: 'UK-881-ZZ',
    status: 'Idle',
    fuel: '95%',
    fuelType: 'Electric',
    trailer: 'No',
    tailLift: 'Yes',
    nextService: '28 June',
    location: [43.8663, 18.4231],
    category: 'Light trucks (up to 3.5t)',
    bodyType: 'Curtain sider',
    capacity: '3.2 t',
    volume: '22 m3',
    configuration: '4x2',
    capacityKg: 3200,
    volumeM3: 22,
    ownershipType: 'owned',
  },
];

export const FleetView = ({ lang, role, userId, companyIds = [], initialOperations }: { initialOperations?:{company:number;damage:number}; lang: Language; role?: Role; userId?: number; companyIds?: number[] }) => {
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const isPlatformAdmin = role === 'superadmin' || role === 'master';
  const [allVehicles, setVehicles] = useState<FleetVehicle[]>([]);
  const [companyFilter, setCompanyFilter] = useState('all');
  // Every company that has vehicles, largest fleet first, so the picker reads like a leaderboard.
  const companyOptions = useMemo(() => {
    const counts = new Map<string, { name: string; count: number }>();
    allVehicles.forEach((vehicle) => {
      const key = vehicle.companyId || NO_COMPANY;
      const entry = counts.get(key) || { name: vehicle.companyName || '', count: 0 };
      counts.set(key, { ...entry, count: entry.count + 1 });
    });
    return [...counts.entries()].sort(([keyA, a], [keyB, b]) => (keyA === NO_COMPANY ? 1 : keyB === NO_COMPANY ? -1 : b.count - a.count || a.name.localeCompare(b.name)));
  }, [allVehicles]);
  // A superadmin sees every vehicle, narrowed to one company when picked and otherwise grouped by
  // company name (vehicles with no company last). Everyone else already gets only their own.
  const companyVehicles = useMemo(() => {
    if (!isPlatformAdmin) return allVehicles;
    const picked = companyFilter === 'all'
      ? allVehicles
      : allVehicles.filter((vehicle) => (vehicle.companyId || NO_COMPANY) === companyFilter);
    return [...picked].sort((a, b) => (!a.companyName ? 1 : 0) - (!b.companyName ? 1 : 0)
      || (a.companyName || '').localeCompare(b.companyName || '')
      || a.systemName.localeCompare(b.systemName));
  }, [allVehicles, companyFilter, isPlatformAdmin]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const t = fleetCopy(lang);
  const fleetScope = useFleetScope(initialOperations?.company || companyIds[0]);
  const { company: operatingCompany, context: fleetContext } = fleetScope;
  const [fleetSection, setFleetSection] = useState<FleetSection>(initialOperations ? 'damages' : 'vehicles');
  const [operationsVehicle, setOperationsVehicle] = useState<number>();
  const [damageTarget, setDamageTarget] = useState(initialOperations?.damage);
  const [detailTarget, setDetailTarget] = useState<{ company: number; id: number; tab: string } | null>(null);
  const operationSection = isOperationSection(fleetSection) ? fleetSection : undefined;
  const [depotFilter, setDepotFilter] = useState('all');
  const allDepots = useFleetDepotOptions(fleetScope.companies, operatingCompany, fleetContext?.depot_records);
  const scopeCompany = operationSection ? String(operatingCompany) : companyFilter;
  const depots = allDepots
    .filter(depot => scopeCompany === 'all' || String(depot.companyId) === scopeCompany)
    .sort((left, right) => left.name.localeCompare(right.name));
  const scopedVehicles = operationSection
    ? allVehicles.filter(vehicle => Number(vehicle.companyId) === operatingCompany)
    : companyVehicles;
  const depotFilters = [
    { id: 'all', label: t('Svi depoi'), count: depots.length },
    ...depots.map(depot => ({ id: String(depot.id), label: depot.name })),
    ...((operationSection ? fleetContext?.all_depots : scopedVehicles.some(vehicle => !vehicle.source?.depot_id))
      ? [{ id: 'unassigned', label: t('Nerazvrstano') }] : []),
  ];
  const activeDepot = depotFilters.some(filter => filter.id === depotFilter) ? depotFilter : 'all';
  const vehicles = scopedVehicles.filter(vehicle => activeDepot === 'all' ||
    (activeDepot === 'unassigned' ? !vehicle.source?.depot_id : String(vehicle.source?.depot_id) === activeDepot));

  const can = (ability: string) => Boolean(fleetContext?.abilities?.includes(ability));
  const isWorkshop = fleetContext?.role === 'workshop';
  const sectionOptions: { value: FleetSection; label: string; icon: typeof Truck }[] = [
    { value: 'vehicles', label: u('fleet.tabs.vehicles', 'Vehicles'), icon: Truck },
    { value: 'documents', label: t('Arhiva'), icon: FileArchive },
    { value: 'statistics', label: u('fleet.tabs.statistics', 'Statistics'), icon: BarChart3 },
  ];
  if (operatingCompany && !isWorkshop) sectionOptions.push({ value: 'handovers', label: t('Primopredaje'), icon: Handshake });
  if (operatingCompany) sectionOptions.push({ value: 'obligations', label: t('Rokovi'), icon: CalendarClock });
  if (can('damage') && !isWorkshop) sectionOptions.push({ value: 'damages', label: t('Štete'), icon: ShieldAlert });
  if (can('depots')) sectionOptions.push({ value: 'depots', label: t('Depoi'), icon: Building2 });

  const changeSection = (section: FleetSection) => {
    setOperationsVehicle(undefined);
    setDamageTarget(undefined);
    setDetailTarget(null);
    if (isOperationSection(section)) {
      const depotCompany = allDepots.find(depot => String(depot.id) === activeDepot)?.companyId;
      if (depotCompany) fleetScope.setCompany(depotCompany);
    }
    setFleetSection(section);
  };
  const openVehicle = (company: number, id: number, tab = 'command') => {
    fleetScope.setCompany(company);
    setDetailTarget({ company, id, tab });
  };
  const openVehicleLog = (section: 'handovers' | 'damages', company: number, id: number) => {
    changeSection(section);
    setDepotFilter('all');
    fleetScope.setCompany(company);
    setOperationsVehicle(id);
  };
  const [editingVehicle, setEditingVehicle] = useState<Record<string, unknown> | null>(null);
  const [mapVehicle, setMapVehicle] = useState<FleetVehicle | null>(null);
  const [archiveVehicleId, setArchiveVehicleId] = useState('');
  const [vehicleDocuments, setVehicleDocuments] = useState<Record<string, unknown>[]>([]);
  const [vehicleDocumentsLoading, setVehicleDocumentsLoading] = useState(false);

  // How full each vehicle is right now, taken from the loads it is currently carrying — the fleet
  // equivalent of a warehouse's occupancy against its capacity.
  const [vehicleLoads, setVehicleLoads] = useState<FleetLoadTotals | null>(null);
  useEffect(() => {
    let active = true;
    setVehicleLoads(null);
    void (async () => {
      try {
        const totals: FleetLoadTotals = {};
        for (let page = 1; active; page += 1) {
          const response = await api.loads.list({
            per_page: 500, page, tracking: true, statuses: 'in_delivery', for_storage: false,
          });
          if (!active) return;
          for (const load of response.data) {
            const vehicleId = String(load.vehicle_id || '');
            if (!vehicleId) continue;
            const current = totals[vehicleId] ??= { weightKg: 0, loads: 0 };
            const weightKg = Number(load.weight_kg);
            if (Number.isFinite(weightKg)) current.weightKg += weightKg;
            current.loads += 1;
          }
          if (page >= (response.meta?.last_page ?? 1) || !response.data.length) break;
        }
        if (active) setVehicleLoads(totals);
      } catch {
        // The vehicle list remains usable when active load data is unavailable.
      }
    })();
    return () => { active = false; };
  }, [role, userId]);

  const loadVehicles = async () => {
    // Every page, not just the first hundred - a superadmin's view is the whole platform's fleet.
    const rows: Array<Record<string, unknown>> = [];
    for (let page = 1; ; page += 1) {
      const response = await api.vehicles.list({ per_page: 100, page });
      rows.push(...response.data);
      const lastPage = Number((response as { meta?: { last_page?: number } }).meta?.last_page || 1);
      if (page >= lastPage || response.data.length === 0) break;
    }
    const scopedRows = rows.filter((row) => {
      if (isCompanyOperationsRole(role) && companyIds.length > 0) return companyIds.includes(Number(row.company_id)) || Boolean(row.carrying_your_load);
      if (role === 'driver' && userId) {
        const permittedUsers = Array.isArray(row.permitted_users)
          ? row.permitted_users as Array<Record<string, unknown>>
          : [];
        const hasViewGrant = permittedUsers.some((permittedUser) => {
          const pivot = permittedUser.pivot && typeof permittedUser.pivot === 'object'
            ? permittedUser.pivot as Record<string, unknown>
            : {};
          return Number(permittedUser.id) === userId && Boolean(pivot.can_view);
        });
        return Number(row.owner_user_id) === userId || Number(row.assigned_driver_user_id) === userId || hasViewGrant;
      }
      return true;
    });
    setVehicles(scopedRows.map((row) => {
      const locations = Array.isArray(row.locations) ? row.locations as Array<Record<string, unknown>> : [];
      const lastLocation = (row.latest_location && typeof row.latest_location === 'object'
        ? row.latest_location
        : locations[locations.length - 1]) as Record<string, unknown> | undefined;
      const features = (row.features && typeof row.features === 'object' ? row.features : {}) as Record<string, unknown>;
      const status = String(row.status || 'idle').toLowerCase();
      return {
        id: String(row.id), transportType: row.transport_type === 'air' ? 'aircraft' : row.transport_type === 'sea' ? 'ship' : 'truck',
        systemName: String(features.system_name || row.registration_number || `Vehicle ${row.id}`),
        model: [row.make, row.model].filter(Boolean).join(' ') || String(row.vehicle_type || ''), plate: String(row.registration_number || ''),
        status: status === 'active' || status === 'available' || status === 'in_use' ? 'Active' : status === 'maintenance' ? 'Maintenance' : 'Idle',
        fuel: '—', fuelType: String(features.fuel_type || '—'), trailer: String(features.trailer || '—'), tailLift: features.tail_lift ? 'Yes' : 'No',
        nextService: String(features.next_service || '—'),
        location: [Number(lastLocation?.latitude || 43.8563), Number(lastLocation?.longitude || 18.4131)] as [number, number],
        category: registryLabel(lang,String(features.resource_type||row.vehicle_type||'—')), bodyType: String(features.body_type || row.vehicle_type || '—'),
        capacity: row.capacity_kg ? `${Number(row.capacity_kg).toLocaleString()} kg` : '—', volume: row.capacity_m3 ? `${row.capacity_m3} m³` : '—',
        configuration: String(features.configuration || '—'), capacityKg: Number(row.capacity_kg || 0), volumeM3: Number(row.capacity_m3 || 0),
        ownershipType: String(row.ownership_type || 'owned'),
        companyId: row.company_id ? String(row.company_id) : '',
        external: isCompanyOperationsRole(role) && !companyIds.includes(Number(row.company_id)),
        companyName: row.company && typeof row.company === 'object' ? String((row.company as Record<string, unknown>).name || '') : '',
        source: row,
      };
    }));
  };
  useEffect(() => { void loadVehicles(); }, [role, userId, companyIds.join(',')]);

  useEffect(() => {
    if (vehicles.length === 0) {
      setArchiveVehicleId('');
      return;
    }
    if (!vehicles.some((vehicle) => vehicle.id === archiveVehicleId)) setArchiveVehicleId(vehicles[0].id);
  }, [archiveVehicleId, vehicles]);

  const loadVehicleDocuments = async () => {
    if (!archiveVehicleId) {
      setVehicleDocuments([]);
      return;
    }
    setVehicleDocumentsLoading(true);
    try {
      const response = await api.documents.list({ vehicle_id: Number(archiveVehicleId), per_page: 100 });
      setVehicleDocuments(response.data);
    } finally {
      setVehicleDocumentsLoading(false);
    }
  };

  useEffect(() => {
    if (fleetSection === 'documents') void loadVehicleDocuments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [archiveVehicleId, fleetSection]);

  const fleetData = vehicles.slice(0, 7).map((vehicle) => ({ name: vehicle.plate, fuel: vehicle.status === 'Active' ? 100 : 0, efficiency: vehicle.status === 'Maintenance' ? 0 : 100 }));
  const statusData = ['Active', 'Maintenance', 'Idle'].map((name) => ({ name, value: vehicles.filter((vehicle) => vehicle.status === name).length }));
  const typeData = (['truck', 'aircraft', 'ship'] as TransportType[]).map((name) => ({ name, value: vehicles.filter((vehicle) => vehicle.transportType === name).length })).filter((item) => item.value > 0);
  const capacityData = vehicles.slice(0, 8).map((vehicle) => ({ name: vehicle.plate || vehicle.systemName, capacity: vehicle.capacityKg, volume: vehicle.volumeM3 }));
  const chartTooltip = { borderRadius: '12px', border: '1px solid #334155', background: '#0f172a', color: '#e2e8f0', fontSize: '12px' };

  const vehicleTypeIcon = {
    truck: Truck,
    aircraft: Plane,
    ship: Ship,
  };
  const selectedArchiveVehicle = vehicles.find((vehicle) => vehicle.id === archiveVehicleId);
  const ownershipLabel = (value: string) => ({
    owned: u('fleet.ownership.owned', 'Owned vehicle'),
    financed: u('fleet.ownership.financed', 'Financed / credit'),
    leasing: u('fleet.ownership.leasing', 'Leasing'),
    rented: u('fleet.ownership.rented', 'Rent / hire'),
    other: u('fleet.ownership.other', 'Other'),
  }[value] || value || '—');

  const fleetStats = useMemo(
    () => [
      {
        label: u('fleet.stats.totalVehicles', 'Total Vehicles'),
        value: String(vehicles.length),
        icon: Truck,
        tone: 'bg-blue-500/10 text-blue-600',
      },
      {
        label: u('fleet.stats.activeNow', 'Active Now'),
        value: String(vehicles.filter((item) => item.status === 'Active').length),
        icon: CheckCircle2,
        tone: 'bg-emerald-500/10 text-emerald-600',
      },
      {
        label: u('fleet.stats.inMaintenance', 'In Maintenance'),
        value: String(vehicles.filter((item) => item.status === 'Maintenance').length),
        icon: Settings,
        tone: 'bg-amber-500/10 text-amber-600',
      },
      {
        label: u('fleet.stats.avgEfficiency', 'Registry Coverage'),
        value: `${vehicles.length ? Math.round((vehicles.filter((item) => item.systemName && item.category && item.bodyType).length / vehicles.length) * 100) : 0}%`,
        icon: BarChart3,
        tone: 'bg-purple-500/10 text-purple-600',
      },
    ],
    [vehicles, lang]
  );

  const openAddVehicle = () => {
    setEditingVehicle(null);
    setIsAddModalOpen(true);
  };
  const openEditVehicle = (vehicle: FleetVehicle) => {
    setEditingVehicle(vehicle.source || null);
    setIsAddModalOpen(true);
  };
  const closeAddVehicle = () => {
    setIsAddModalOpen(false);
    setEditingVehicle(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-3"
    >
      <PageHeader
        icon={Truck}
        title={isPlatformAdmin ? fleetCopy(lang)('Globalna flota') : u('fleet.title', 'My Fleet')}
        subtitle={u('fleet.subtitle', 'Manage and monitor your vehicle assets')}
        actions={
          <div className="flex max-w-full min-w-0 flex-wrap items-center justify-end gap-2">
            <div className="max-w-full min-w-0">
              <SegmentedControl
                label={u('fleet.title', 'My Fleet')}
                wrap
                value={fleetSection}
                onChange={changeSection}
                options={sectionOptions}
              />
            </div>
            {(!fleetContext || can('create')) && !isWorkshop && (
              <Button className="shrink-0 rounded-full" onClick={openAddVehicle}>
                <Plus className="mr-2 h-4 w-4" />{u('fleet.addVehicle', 'Add Vehicle')}
              </Button>
            )}
          </div>
        }
        filters={operationSection === 'depots' ? undefined : depotFilters}
        activeFilter={activeDepot}
        onFilterChange={value => {
          setDepotFilter(String(value));
          setOperationsVehicle(undefined);
          setDamageTarget(undefined);
        }}
        filtersAside={isPlatformAdmin && (
          <IconSelect
            value={operationSection ? String(operatingCompany || '') : companyFilter}
            onChange={(value) => {
              setDetailTarget(null);
              setOperationsVehicle(undefined);
              setDamageTarget(undefined);
              setDepotFilter('all');
              const company = Number(value);
              if (company) fleetScope.setCompany(company);
              if (!operationSection) setCompanyFilter(value);
            }}
            options={operationSection
              ? fleetScope.companies.map(({ id, name }) => ({ value: String(id), label: name, icon: Building2 }))
              : [
                  { value: 'all', label: `${u('fleet.allCompanies', 'All companies')} (${allVehicles.length})`, icon: Building2 },
                  ...companyOptions.map(([key, entry]) => ({
                    value: key,
                    label: `${key === NO_COMPANY ? u('fleet.noCompany', 'No company') : entry.name || `#${key}`} (${entry.count})`,
                    icon: Building2,
                  })),
                ]}
            placeholder={u('fleet.allCompanies', 'All companies')}
            ariaLabel={u('fleet.filterByCompany', 'Filter vehicles by company')}
            icon={Building2}
            searchable
            searchPlaceholder={u('fleet.searchCompanies', 'Search companies...')}
            noResults={u('fleet.noCompanies', 'No companies found.')}
            className="w-56 max-w-full [&_button]:h-8 [&_button]:rounded-xl [&_button]:text-xs"
          />
        )}
        stats={fleetStats}
      />

      <AnimatePresence initial={false} mode="popLayout">
      <motion.div
        key={fleetSection}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-3"
      >
      {fleetSection === 'statistics' && <section className="grid gap-3 xl:grid-cols-12">
        <Card className="shadow-none xl:col-span-3" contentClassName="p-4">
          <div className="flex items-center gap-2"><Gauge className="h-4 w-4 text-emerald-500" /><div><p className="text-sm font-black dark:text-white">{u('fleet.statusMix', 'Fleet readiness')}</p><p className="text-[11px] text-slate-500">{u('fleet.statusMixSub', 'Vehicles grouped by live status')}</p></div></div>
          <div className="mt-2 h-56"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={76} paddingAngle={3}><Cell fill="#10b981" /><Cell fill="#f59e0b" /><Cell fill="#64748b" /></Pie><Tooltip contentStyle={chartTooltip} itemStyle={{ color: '#e2e8f0' }} labelStyle={{ color: '#e2e8f0' }} /><Legend iconType="circle" wrapperStyle={{ fontSize: '10px' }} /></PieChart></ResponsiveContainer></div>
        </Card>
        <Card className="shadow-none xl:col-span-3" contentClassName="p-4">
          <div className="flex items-center gap-2"><Truck className="h-4 w-4 text-sky-500" /><div><p className="text-sm font-black dark:text-white">{u('fleet.transportMix', 'Transport mix')}</p><p className="text-[11px] text-slate-500">{u('fleet.transportMixSub', 'Assets by transport category')}</p></div></div>
          <div className="mt-3 h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={typeData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} /><Tooltip cursor={false} contentStyle={chartTooltip} /><Bar dataKey="value" name="Vehicles" fill="#0ea5e9" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </Card>
        <Card className="shadow-none xl:col-span-6" contentClassName="p-4">
          <div className="flex items-center gap-2"><BarChart3 className="h-4 w-4 text-violet-500" /><div><p className="text-sm font-black dark:text-white">{u('fleet.capacityProfile', 'Fleet capacity profile')}</p><p className="text-[11px] text-slate-500">{u('fleet.capacityProfileSub', 'Registered payload and volume by vehicle')}</p></div></div>
          <div className="mt-3 h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={capacityData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.35} vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} /><YAxis yAxisId="kg" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} /><YAxis yAxisId="m3" orientation="right" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} /><Tooltip cursor={false} contentStyle={chartTooltip} /><Legend wrapperStyle={{ fontSize: '11px' }} /><Bar yAxisId="kg" dataKey="capacity" name="Payload kg" fill="#8b5cf6" radius={[5, 5, 0, 0]} /><Bar yAxisId="m3" dataKey="volume" name="Volume m³" fill="#0ea5e9" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </Card>
      </section>}

      {fleetSection === 'vehicles' && (
        <FleetCapacitySlider lang={lang} vehicles={vehicles} totals={vehicleLoads} />
      )}

      {fleetSection === 'statistics' && <div className="grid gap-3 lg:grid-cols-3">
        <Card title={u('fleet.fuelEfficiencyTitle', 'Fuel Consumption & Efficiency')} className="lg:col-span-2">
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={fleetData}>
                <defs>
                  <linearGradient id="colorFuel" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00AEEF" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00AEEF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                />
                <Area type="monotone" dataKey="fuel" stroke="#00AEEF" fillOpacity={1} fill="url(#colorFuel)" />
                <Line type="monotone" dataKey="efficiency" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 4 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title={u('fleet.maintenanceAlerts', 'Maintenance Alerts')}>
          <div className="space-y-4">
            {vehicles
              .filter((v) => v.status === 'Maintenance' || v.nextService === 'Tomorrow')
              .map((v) => (
                <div key={v.id} className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800 flex items-start gap-4">
                  <div className="w-10 h-10 bg-white dark:bg-slate-800 rounded-full flex items-center justify-center shrink-0 shadow-sm">
                    <Settings className="text-amber-600 w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold dark:text-white">{v.systemName}</p>
                    <p className="text-xs text-slate-500">
                      {u('fleet.serviceDue', 'Service due:')} <span className="font-bold text-amber-600">{v.nextService}</span>
                    </p>
                    <Button size="sm" variant="outline" className="mt-2 h-7 text-[10px] rounded-full">
                      {u('fleet.scheduleNow', 'Schedule Now')}
                    </Button>
                  </div>
                </div>
              ))}
            <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ShieldCheck className="text-emerald-500 w-5 h-5" />
                <span className="text-sm font-medium dark:text-white">{u('fleet.allOtherVehiclesSafe', 'All other vehicles safe')}</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
          </div>
        </Card>
      </div>}

      {fleetSection === 'vehicles' && <Card contentClassName="p-0">
        <div className="overflow-x-auto">
          <DataTable>
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500 dark:border-slate-800">
                <th className="p-3">{u('fleet.table.vehicle', 'Vehicle')}</th>
                <th className="p-3">{u('fleet.table.licensePlate', 'Registry / Plate')}</th>
                <th className="p-3">{u('fleet.table.fuelType', 'Fuel Type')}</th>
                <th className="p-3">{u('fleet.table.trailer', 'Trailer')}</th>
                <th className="p-3">{u('fleet.table.tailLift', 'Tail Lift')}</th>
                <th className="p-3">{u('fleet.table.status', 'Status')}</th>
                <th className="p-3">{u('tracking.capacity', 'Capacity')}</th>
                <th className="p-3">{u('tracking.utilisation', 'Utilisation')}</th>
                <th className="p-3">{u('fleet.table.fuelLevel', 'Fuel Level')}</th>
                <th className="p-3">{u('fleet.table.nextService', 'Next Service')}</th>
                <th className="p-3">{u('Action', 'Action')}</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map((v) => {
                const Icon = vehicleTypeIcon[v.transportType];
                const company = Number(v.companyId);
                const canOpenDetail = !v.external && fleetScope.companies.some(option => option.id === company);
                const preview = v.transportType === 'truck' && v.source ? (
                  <VehicleIllustration compact vehicle={v.source} label={t('Generički prikaz vozila')} />
                ) : (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                    <Icon className="h-4 w-4 text-slate-500" />
                  </div>
                );
                return (
                  <tr key={v.id} className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900/50">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        {preview}
                        <div className="min-w-0">
                          {canOpenDetail ? (
                            <button type="button" className="cursor-pointer whitespace-nowrap text-left font-bold text-primary hover:underline"
                              onClick={() => openVehicle(company, Number(v.id))}>
                              {v.systemName}
                            </button>
                          ) : (
                            <p className="truncate font-bold dark:text-white">{v.systemName}</p>
                          )}
                          <p className="truncate text-xs text-slate-500">{v.model}</p>
                          {isPlatformAdmin && (
                            <p className="flex items-center gap-1 truncate text-[11px] font-bold text-primary">
                              <Building2 className="h-3 w-3 shrink-0" />{v.companyName || u('fleet.noCompany', 'No company')}
                            </p>
                          )}
                          {v.external && (
                            <p className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black uppercase text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                              <Handshake className="h-3 w-3 shrink-0" />
                              {u('fleet.partnerVehicle', 'Partner vehicle')}
                              {v.source?.owner && typeof v.source.owner === 'object' ? ` · ${String((v.source.owner as Record<string, unknown>).name || '')}` : ''}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-sm text-slate-500 font-mono">{v.plate}</td>
                    <td className="p-3 text-sm text-slate-500">{trFuelType(lang, v.fuelType)}</td>
                    <td className="p-3 text-sm text-slate-500">{v.trailer}</td>
                    <td className="p-3 text-sm text-slate-500">{v.tailLift}</td>
                    <td className="p-3">
                      <span
                        className={cn(
                          'px-2 py-1 rounded-full text-[10px] font-bold uppercase',
                          v.status === 'Active'
                            ? 'bg-emerald-100 text-emerald-600'
                            : v.status === 'Maintenance'
                              ? 'bg-amber-100 text-amber-600'
                              : 'bg-slate-100 text-slate-600'
                        )}
                      >
                        {fleetCopy(lang)(statusKey[String(v.source?.status||'')]||'')||trVehicleStatus(lang, v.status)}
                      </span>
                    </td>
                    <td className="p-3 text-sm text-slate-500">
                      <p className="font-bold text-slate-700 dark:text-slate-200">{v.capacity}</p>
                      <p className="text-xs">{v.volume}</p>
                    </td>
                    <td className="p-3">
                      {(() => {
                        const carried = vehicleLoads ? vehicleLoads[v.id] ?? { weightKg: 0, loads: 0 } : null;
                        const percentage = capacityUsedPercent(carried?.weightKg, v.capacityKg);
                        const fill = percentage ?? 0;
                        return (
                          <div className="min-w-[120px]">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 max-w-[70px] flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                <div
                                  className={cn('h-full rounded-full', fill >= 90 ? 'bg-red-500' : fill >= 70 ? 'bg-amber-500' : 'bg-primary')}
                                  style={{ width: `${fill}%` }}
                                />
                              </div>
                              <span className="text-xs font-bold dark:text-white">{percentage === null ? '—' : `${percentage}%`}</span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                              {carried ? `${carried.weightKg.toLocaleString()} kg · ${carried.loads} ${u('tracking.activeLoads', 'active loads')}` : '—'}
                            </p>
                          </div>
                        );
                      })()}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden max-w-[60px]">
                          <div
                            className={cn('h-full rounded-full', parseInt(v.fuel, 10) < 30 ? 'bg-red-500' : 'bg-primary')}
                            style={{ width: v.fuel }}
                          />
                        </div>
                        <span className="text-xs font-bold dark:text-white">{v.fuel}</span>
                      </div>
                    </td>
                    <td className="p-3 text-sm text-slate-500">{v.nextService}</td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setMapVehicle(v)}
                          title={u('fleet.openVehicleMap', 'Open vehicle map')}
                          aria-label={u('fleet.openVehicleMap', 'Open vehicle map')}
                          className="cursor-pointer rounded-lg bg-slate-100 p-2 transition hover:text-primary dark:bg-slate-800"
                        >
                          <MapIcon className="w-4 h-4" />
                        </button>
                        {canOpenDetail && !isWorkshop && (
                          <button type="button" title={t('Primopredaje')} aria-label={t('Primopredaje')}
                            onClick={() => openVehicleLog('handovers', company, Number(v.id))}
                            className="cursor-pointer rounded-lg bg-slate-100 p-2 hover:text-primary dark:bg-slate-800">
                            <Handshake className="h-4 w-4" />
                          </button>
                        )}
                        {/* A partner's truck can be followed here, not edited. */}
                        {!v.external && (
                          <button
                            type="button"
                            onClick={() => openEditVehicle(v)}
                            title={u('fleet.editVehicleTitle', 'Edit vehicle')}
                            aria-label={u('fleet.editVehicleTitle', 'Edit vehicle')}
                            className="cursor-pointer rounded-lg bg-slate-100 p-2 transition hover:text-primary dark:bg-slate-800"
                          >
                            <Settings className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </DataTable>
        </div>
      </Card>}

      {fleetSection === 'documents' && (
        <div className="space-y-3">
          <Card className="shadow-none" contentClassName="p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0 flex-1">
                <p className="mb-1 text-[10px] font-black uppercase tracking-wider text-slate-500">{u('fleet.archive.selectVehicle', 'Vehicle archive')}</p>
                <IconSelect
                  value={archiveVehicleId}
                  onChange={setArchiveVehicleId}
                  options={vehicles.map((vehicle) => ({ value: vehicle.id, label: `${vehicle.systemName} · ${vehicle.plate}`, icon: vehicleTypeIcon[vehicle.transportType] }))}
                  placeholder={u('fleet.archive.selectVehiclePlaceholder', 'Select a vehicle')}
                  ariaLabel={u('fleet.archive.selectVehicle', 'Vehicle archive')}
                  icon={Truck}
                  searchable
                  searchPlaceholder={u('fleet.archive.searchVehicle', 'Search vehicles...')}
                  noResults={u('fleet.archive.noVehicles', 'No vehicles found.')}
                  className="max-w-xl [&_button]:h-11 [&_button]:rounded-xl [&_button]:text-sm"
                />
              </div>
              {selectedArchiveVehicle && (
                <span className="inline-flex h-9 shrink-0 items-center rounded-full border border-sky-200 bg-sky-50 px-3 text-xs font-bold text-sky-700 dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-300">
                  {u('fleet.ownership.label', 'Ownership')}: {ownershipLabel(selectedArchiveVehicle.ownershipType)}
                </span>
              )}
            </div>
            <p className="mt-3 text-xs text-slate-500">{u('fleet.archive.help', 'Keep ownership papers, service records, invoices and every future document in this vehicle’s archive.')}</p>
          </Card>

          {archiveVehicleId ? (
            <div className="grid items-start gap-3 xl:grid-cols-5">
              <div className="xl:col-span-2">
                <DocumentUploadCard
                  lang={lang}
                  attachTo={ARCHIVE}
                  vehicleId={archiveVehicleId}
                  onUploaded={loadVehicleDocuments}
                />
              </div>
              <Card className="shadow-none xl:col-span-3" contentClassName="p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-primary"><FileArchive className="h-4 w-4" /><p className="text-xs font-black uppercase tracking-wider">{u('fleet.archive.documents', 'Vehicle documents')}</p></div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500 dark:bg-slate-800">{vehicleDocuments.length}</span>
                </div>
                <div className="space-y-2">
                  {vehicleDocuments.map((document) => {
                    const id = String(document.id);
                    const name = String(document.name || '—');
                    const type = String(document.type || 'OTHER');
                    const comment = String(document.comment || '');
                    return (
                      <div key={id} className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><FileText className="h-4 w-4" /></span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-slate-800 dark:text-white" title={name}>{name}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span className={cn('rounded border px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider', documentTypeTone(type))}>{documentTypeLabel(lang, type)}</span>
                            <span className="text-[10px] text-slate-400">{formatDocumentSize(Number(document.size_bytes || 0))} · {String(document.created_at || '').replace('T', ' ').slice(0, 16)}</span>
                          </div>
                          {comment && <p className="mt-1 whitespace-pre-wrap text-[11px] text-slate-500 dark:text-slate-400">{comment}</p>}
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <button type="button" title={u('documents.download', 'Download')} onClick={() => void api.documents.open(id, name, false)} className="cursor-pointer rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-primary dark:hover:bg-slate-800"><Download className="h-4 w-4" /></button>
                          <button type="button" title={u('common.delete', 'Delete')} onClick={() => void api.documents.remove(id).then(loadVehicleDocuments)} className="cursor-pointer rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-500 dark:hover:bg-slate-800"><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </div>
                    );
                  })}
                  {vehicleDocuments.length === 0 && <p className="py-8 text-center text-sm text-slate-500">{vehicleDocumentsLoading ? u('common.loading', 'Loading') : u('fleet.archive.empty', 'This vehicle has no archived documents yet.')}</p>}
                </div>
              </Card>
            </div>
          ) : (
            <Card className="shadow-none"><p className="py-8 text-center text-sm text-slate-500">{u('fleet.archive.noVehicles', 'No vehicles found.')}</p></Card>
          )}
        </div>
      )}
      </motion.div>
      </AnimatePresence>

      {(operationSection || detailTarget) && (
        <FleetWorkspace
          key={operatingCompany}
          lang={lang}
          scope={fleetScope}
          section={operationSection}
          depot={activeDepot === 'all' ? '' : activeDepot}
          initialVehicle={operationsVehicle}
          initialDamage={damageTarget}
          detailTarget={detailTarget?.company === operatingCompany ? detailTarget : null}
          onOpenVehicle={(id, tab) => openVehicle(operatingCompany, id, tab)}
          onCloseVehicle={() => setDetailTarget(null)}
          onOpenLog={(section, id) => openVehicleLog(section, operatingCompany, id)}
          onChanged={() => void loadVehicles()}
        />
      )}
      <RegisterVehicleModal
        open={isAddModalOpen}
        lang={lang}
        ownerUserId={role === 'driver' ? userId : undefined}
        assignedDriverUserId={role === 'driver' ? userId : undefined}
        companyId={editingVehicle
          ? Number(editingVehicle.company_id) || undefined
          : isPlatformAdmin
            ? (operationSection ? operatingCompany : Number(companyFilter)) || undefined
            : isCompanyOperationsRole(role) ? companyIds[0] : undefined}
        initialVehicle={editingVehicle}
        onClose={closeAddVehicle}
        onCreated={() => {
          closeAddVehicle();
          void loadVehicles();
        }}
      />
      <AddressMapModal
        open={Boolean(mapVehicle)}
        lang={lang}
        title={mapVehicle ? `${mapVehicle.systemName} · ${mapVehicle.plate}` : u('fleet.vehicleLocation', 'Vehicle location')}
        initialPosition={mapVehicle?.location || null}
        viewOnly
        onClose={() => setMapVehicle(null)}
        onSelect={() => setMapVehicle(null)}
      />
    </motion.div>
  );
};
