import { memo, useCallback, useMemo } from 'react';
import Flatpickr from 'react-flatpickr';
import {
  Box, Boxes, BriefcaseBusiness, Building2, CalendarDays, CalendarRange, Coins, Container,
  DollarSign, FileText, Layers, Lock, MapPin, Navigation, Package, PackageSearch, Plane,
  ShieldAlert, ShieldCheck, Ship, Stamp, Tags, Thermometer, Train, Truck, Warehouse, Weight,
  Zap, type LucideIcon,
} from 'lucide-react';
import { flatpickrI18n, ui } from '../../i18n';
import { SUPPORTED_CURRENCIES } from '../../lib/currency';
import type { Language } from '../../types';
import { Label, TextField } from '../modals/AddWarehouseModal/fields';
import { INCOTERM_OPTIONS, ROAD_CHARACTERISTIC_OPTIONS, VEHICLE_OPTIONS } from '../modals/loadFormOptions';
import { FilterDropdownRow, filterLabelWithCount, type FilterDropdown } from '../ui/FilterDropdownRow';
import { FilterOptionList } from '../ui/FilterOptionList';
import type { TrackingFiltersState } from './useTrackingFilters';

const TRACKING_SERVICES = ['FTL', 'LTL', 'Express', 'Dedicated', 'Standard', 'Priority', 'Economy', 'Charter', 'FCL', 'Groupage'] as const;

// Keep Flatpickr's alternate input mounted when unrelated filters or results change.
const DATE_INPUT_CLASS = 'absolute inset-0 h-10 w-full cursor-pointer rounded-lg border border-slate-200 bg-white pl-8 pr-2 text-xs font-semibold text-slate-600 outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200';

const DatePickerField = memo(({ value, onChange, placeholder, minDate, maxDate, lang }: { value?: Date; onChange: (date?: Date) => void; placeholder: string; minDate?: Date; maxDate?: Date; lang: Language }) => {
  const options = useMemo(
    () => ({ dateFormat: 'Y-m-d', altInput: true, altInputClass: DATE_INPUT_CLASS, altFormat: 'd.m.Y', locale: flatpickrI18n(lang), allowInput: true, minDate, maxDate }),
    [lang, minDate, maxDate]
  );
  const handleChange = useCallback(([date]: Date[]) => onChange(date), [onChange]);

  return (
    <span className="relative block h-10">
      <CalendarRange className="pointer-events-none absolute left-2.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      <Flatpickr value={value} options={options} onChange={handleChange} placeholder={placeholder} className={DATE_INPUT_CLASS} />
    </span>
  );
});

type Props = {
  lang: Language;
  filters: TrackingFiltersState;
  update: (values: Partial<TrackingFiltersState>) => void;
  onClear: () => void;
};

type Choice = { id: string; label: string; icon: LucideIcon };
type ChoiceKey = 'transportType' | 'service' | 'equipment' | 'characteristic' | 'incoterm';
type RangeKey = 'weight' | 'volume' | 'pallets' | 'temperature';

export function TrackingFilters({ lang, filters, update, onClear }: Props) {
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const setFrom = useCallback((dateFrom?: Date) => update({ dateFrom }), [update]);
  const setTo = useCallback((dateTo?: Date) => update({ dateTo }), [update]);
  const routeCount = [filters.origin, filters.destination].filter(Boolean).length;
  const dateCount = [filters.dateFrom, filters.dateTo].filter(Boolean).length;
  const requirements = [
    { id: 'adrOnly', label: 'ADR', icon: ShieldAlert },
    { id: 'urgentOnly', label: u('tracking.urgentOnly', 'Urgent'), icon: Zap },
    { id: 'insuranceRequired', label: u('tracking.insuranceRequired', 'Insurance'), icon: ShieldCheck },
    { id: 'customsRequired', label: u('tracking.customsRequired', 'Customs'), icon: Stamp },
    { id: 'securityRequired', label: u('tracking.securityRequired', 'Security'), icon: Lock },
  ] as const;
  const selectedRequirements = requirements.filter(item => filters[item.id]).map(item => item.id);

  const choice = (id: ChoiceKey, label: string, icon: LucideIcon, options: Choice[], title = label): FilterDropdown => ({
    id, title, icon,
    label: filterLabelWithCount(label, filters[id] ? 1 : 0),
    isActive: Boolean(filters[id]),
    content: (
      <FilterOptionList
        multiple={false}
        options={options}
        selectedIds={[filters[id]]}
        onToggle={value => update({ [id]: filters[id] === value ? '' : value })}
      />
    ),
    onClear: () => update({ [id]: '' }),
  });

  const range = (id: RangeKey, label: string, title: string, icon: LucideIcon): FilterDropdown => {
    const min = `${id}Min` as const;
    const max = `${id}Max` as const;
    return {
      id, label, title, icon,
      isActive: Boolean(filters[min] || filters[max]),
      content: (
        <div className="grid grid-cols-2 gap-2">
          {[min, max].map(key => (
            <label key={key}>
              <Label>{key === min ? u('tracking.min', 'Min') : u('tracking.max', 'Max')}</Label>
              <TextField
                type="number"
                min={id === 'temperature' ? undefined : 0}
                value={filters[key]}
                onChange={event => update({ [key]: event.target.value })}
              />
            </label>
          ))}
        </div>
      ),
      onClear: () => update({ [min]: '', [max]: '' }),
    };
  };

  const pills: FilterDropdown[] = [
    choice('transportType', u('feed.exchangeFilters.transport', 'Transport'), Layers, [
      { id: 'road', label: u('postLoadModal.transport.road', 'Road'), icon: Truck },
      { id: 'air', label: u('postLoadModal.transport.air', 'Air'), icon: Plane },
      { id: 'sea', label: u('postLoadModal.transport.sea', 'Sea'), icon: Ship },
      { id: 'rail', label: u('postLoadModal.transport.rail', 'Rail'), icon: Train },
      { id: 'warehouse', label: u('tracking.storage', 'Storage'), icon: Warehouse },
    ], u('tracking.transportMode', 'Transport mode')),
    choice('service', u('tracking.service', 'Service'), BriefcaseBusiness,
      TRACKING_SERVICES.map(id => ({ id, label: id, icon: id === 'Express' || id === 'Priority' ? Zap : Package }))),
    {
      id: 'route',
      label: filterLabelWithCount(u('feed.exchangeFilters.route', 'Route'), routeCount),
      title: u('feed.exchangeFilters.route', 'Route'),
      icon: MapPin,
      isActive: routeCount > 0,
      content: (
        <div className="grid gap-2">
          <label>
            <Label>{u('tracking.origin', 'Origin')}</Label>
            <TextField icon={MapPin} value={filters.origin} onChange={e => update({ origin: e.target.value })}
              placeholder={u('tracking.chooseOrigin', 'Choose origin')} />
          </label>
          <label>
            <Label>{u('tracking.destination', 'Destination')}</Label>
            <TextField icon={Navigation} value={filters.destination} onChange={e => update({ destination: e.target.value })}
              placeholder={u('tracking.chooseDestination', 'Choose destination')} />
          </label>
        </div>
      ),
      onClear: () => update({ origin: '', destination: '' }),
    },
    choice('characteristic', u('feed.exchangeFilters.cargo', 'Cargo'), PackageSearch,
      ROAD_CHARACTERISTIC_OPTIONS.map(id => ({ id, label: id, icon: id === 'ADR' ? ShieldAlert : id === 'Express' ? Zap : Tags })),
      u('tracking.loadCharacteristics', 'Load characteristics')),
    choice('equipment', u('feed.exchangeFilters.equipment', 'Equipment'), Boxes,
      VEHICLE_OPTIONS.map(id => ({ id, label: id, icon: Container }))),
    range('weight', u('feed.exchangeFilters.weight', 'Weight'), u('tracking.weightRange', 'Weight (kg)'), Weight),
    {
      id: 'date',
      label: filterLabelWithCount(u('feed.exchangeFilters.date', 'Date'), dateCount),
      title: u('tracking.date', 'Date'),
      icon: CalendarDays,
      isActive: dateCount > 0,
      content: (
        <div className="grid grid-cols-2 gap-2">
          <label>
            <Label>{u('tracking.from', 'From')}</Label>
            <DatePickerField value={filters.dateFrom} onChange={setFrom} placeholder="dd.mm.yyyy" maxDate={filters.dateTo} lang={lang} />
          </label>
          <label>
            <Label>{u('tracking.to', 'To')}</Label>
            <DatePickerField value={filters.dateTo} onChange={setTo} placeholder="dd.mm.yyyy" minDate={filters.dateFrom} lang={lang} />
          </label>
        </div>
      ),
      onClear: () => update({ dateFrom: undefined, dateTo: undefined }),
    },
    {
      id: 'price',
      label: u('legacy.sidebarFilter.price', 'Price'),
      title: u('tracking.priceRange', 'Price range'),
      icon: DollarSign,
      isActive: Boolean(filters.minPrice || filters.maxPrice || filters.currency),
      content: (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <label>
              <Label>{u('tracking.minPrice', 'Min price')}</Label>
              <TextField type="number" min={0} value={filters.minPrice} onChange={e => update({ minPrice: e.target.value })} />
            </label>
            <label>
              <Label>{u('tracking.maxPrice', 'Max price')}</Label>
              <TextField type="number" min={0} value={filters.maxPrice} onChange={e => update({ maxPrice: e.target.value })} />
            </label>
          </div>
          <div>
            <Label>{u('feed.exchangeFilters.currency', 'Currency')}</Label>
            <FilterOptionList
              multiple={false}
              options={SUPPORTED_CURRENCIES.map(id => ({ id, label: id, icon: Coins }))}
              selectedIds={[filters.currency]}
              onToggle={currency => update({ currency: filters.currency === currency ? '' : currency })}
            />
          </div>
        </div>
      ),
      onClear: () => update({ minPrice: '', maxPrice: '', currency: '' }),
    },
    {
      id: 'requirements',
      label: filterLabelWithCount(u('feed.exchangeFilters.specialRequirements', 'Special Requirements'), selectedRequirements.length),
      title: u('feed.exchangeFilters.specialRequirements', 'Special Requirements'),
      icon: ShieldCheck,
      isActive: selectedRequirements.length > 0,
      content: (
        <FilterOptionList
          options={requirements}
          selectedIds={selectedRequirements}
          onToggle={key => update({ [key]: !filters[key] })}
        />
      ),
      onClear: () => update({
        adrOnly: false, urgentOnly: false, insuranceRequired: false, customsRequired: false, securityRequired: false,
      }),
    },
    {
      id: 'partner',
      label: u('tracking.carriersPartners', 'Carriers / Partners'),
      title: u('tracking.carriersPartners', 'Carriers / Partners'),
      icon: Building2,
      isActive: Boolean(filters.partner),
      content: (
        <TextField icon={Building2} value={filters.partner} onChange={e => update({ partner: e.target.value })}
          aria-label={u('tracking.carriersPartners', 'Carriers / Partners')} placeholder={u('tracking.choosePartner', 'Choose partner')} />
      ),
      onClear: () => update({ partner: '' }),
    },
    choice('incoterm', 'Incoterms', FileText, INCOTERM_OPTIONS.map(id => ({ id, label: id, icon: FileText }))),
    range('volume', u('feed.storage.volume', 'Volume'), u('tracking.volumeRange', 'Volume (m³)'), Box),
    range('pallets', u('feed.storage.pallets', 'Pallets'), u('tracking.palletsRange', 'Pallets'), Layers),
    range('temperature', u('tracking.temperatureRange', 'Temperature (°C)'), u('tracking.temperatureRange', 'Temperature (°C)'), Thermometer),
  ];

  const all = u('feed.exchangeFilters.all', 'All');
  pills.unshift({ id: 'all', label: all, title: all, icon: Layers, isActive: !pills.some(pill => pill.isActive), content: null });

  return <FilterDropdownRow lang={lang} pills={pills} onClear={onClear} />;
}
