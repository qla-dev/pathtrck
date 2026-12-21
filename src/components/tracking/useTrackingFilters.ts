import { useCallback, useEffect, useState } from 'react';
import { trPackageStatus, ui } from '../../i18n';
import type { Language, Package, Role } from '../../types';

const apiDate = (date?: Date) => date
  ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  : undefined;

const initialFilters = {
  transportType: '',
  service: '',
  origin: '',
  destination: '',
  dateFrom: undefined as Date | undefined,
  dateTo: undefined as Date | undefined,
  minPrice: '',
  maxPrice: '',
  currency: '',
  partner: '',
  equipment: '',
  characteristic: '',
  incoterm: '',
  adrOnly: false,
  urgentOnly: false,
  weightMin: '',
  weightMax: '',
  volumeMin: '',
  volumeMax: '',
  palletsMin: '',
  palletsMax: '',
  temperatureMin: '',
  temperatureMax: '',
  insuranceRequired: false,
  customsRequired: false,
  securityRequired: false,
};

export type TrackingFiltersState = typeof initialFilters;

export function useTrackingFilters(lang: Language, role: Role) {
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<Package['status'] | 'all'>('all');
  const [filters, setFilters] = useState(initialFilters);
  const update = useCallback((values: Partial<TrackingFiltersState>) => {
    setFilters(current => ({ ...current, ...values }));
  }, []);
  const {
    transportType, service, origin, destination, dateFrom, dateTo, minPrice, maxPrice, currency,
    partner, equipment, characteristic, incoterm, adrOnly, urgentOnly, weightMin, weightMax,
    volumeMin, volumeMax, palletsMin, palletsMax, temperatureMin, temperatureMax,
    insuranceRequired, customsRequired, securityRequired,
  } = filters;

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const clearFilters = () => {
    setFilters(initialFilters);
    setQuery('');
    setDebouncedQuery('');
    setStatusFilter('all');
  };

  const trackingFilterParams = {
    tracking: true,
    for_storage: transportType === 'warehouse' ? true : role === 'user' ? undefined : false,
    tracking_search: debouncedQuery || undefined,
    transport_types: transportType || undefined,
    services: service || undefined,
    origin: origin || undefined,
    destination: destination || undefined,
    tracking_date_from: apiDate(dateFrom),
    tracking_date_to: apiDate(dateTo),
    budget_min: minPrice || undefined,
    budget_max: maxPrice || undefined,
    currencies: currency || undefined,
    partner: partner || undefined,
    equipment: equipment || undefined,
    characteristics: characteristic || undefined,
    incoterms: incoterm || undefined,
    tracking_requires_adr: adrOnly || undefined,
    tracking_is_urgent: urgentOnly || undefined,
    weight_min: weightMin || undefined,
    weight_max: weightMax || undefined,
    volume_min: volumeMin || undefined,
    volume_max: volumeMax || undefined,
    pallets_min: palletsMin || undefined,
    pallets_max: palletsMax || undefined,
    temperature_min: temperatureMin || undefined,
    temperature_max: temperatureMax || undefined,
    requirements: [insuranceRequired && 'insurance', customsRequired && 'customs_bonded', securityRequired && 'security']
      .filter(Boolean)
      .join(',') || undefined,
  };

  const activeFilters = [
    transportType && {
      key: 'transport',
      label: transportType === 'warehouse'
        ? u('tracking.storage', 'Storage')
        : u(`postLoadModal.transport.${transportType}`, transportType[0].toUpperCase() + transportType.slice(1)),
      clear: () => update({ transportType: '' }),
    },
    service && { key: 'service', label: service, clear: () => update({ service: '' }) },
    statusFilter !== 'all' && { key: 'status', label: trPackageStatus(lang, statusFilter), clear: () => setStatusFilter('all') },
    origin && { key: 'origin', label: origin, clear: () => update({ origin: '' }) },
    destination && { key: 'destination', label: destination, clear: () => update({ destination: '' }) },
    (dateFrom || dateTo) && {
      key: 'date',
      label: dateFrom && dateTo
        ? `${dateFrom.toLocaleDateString()} – ${dateTo.toLocaleDateString()}`
        : dateFrom
          ? `${u('tracking.from', 'From')} ${dateFrom.toLocaleDateString()}`
          : `${u('tracking.to', 'To')} ${dateTo!.toLocaleDateString()}`,
      clear: () => update({ dateFrom: undefined, dateTo: undefined }),
    },
    (minPrice || maxPrice) && { key: 'price', label: `${minPrice || '0'} – ${maxPrice || '∞'} ${currency || ''}`.trim(), clear: () => update({ minPrice: '', maxPrice: '', currency: '' }) },
    currency && !minPrice && !maxPrice && { key: 'currency', label: currency, clear: () => update({ currency: '' }) },
    partner && { key: 'partner', label: partner, clear: () => update({ partner: '' }) },
    equipment && { key: 'equipment', label: equipment, clear: () => update({ equipment: '' }) },
    characteristic && { key: 'characteristic', label: characteristic, clear: () => update({ characteristic: '' }) },
    incoterm && { key: 'incoterm', label: incoterm, clear: () => update({ incoterm: '' }) },
    adrOnly && { key: 'adr', label: 'ADR', clear: () => update({ adrOnly: false }) },
    urgentOnly && { key: 'urgent', label: u('tracking.urgentOnly', 'Urgent'), clear: () => update({ urgentOnly: false }) },
    (weightMin || weightMax) && { key: 'weight', label: `${weightMin || '0'} – ${weightMax || '∞'} kg`, clear: () => update({ weightMin: '', weightMax: '' }) },
    (volumeMin || volumeMax) && { key: 'volume', label: `${volumeMin || '0'} – ${volumeMax || '∞'} m³`, clear: () => update({ volumeMin: '', volumeMax: '' }) },
    (palletsMin || palletsMax) && { key: 'pallets', label: `${palletsMin || '0'} – ${palletsMax || '∞'} ${u('tracking.pallets', 'pallets')}`, clear: () => update({ palletsMin: '', palletsMax: '' }) },
    (temperatureMin || temperatureMax) && { key: 'temperature', label: `${temperatureMin || '-∞'} – ${temperatureMax || '∞'} °C`, clear: () => update({ temperatureMin: '', temperatureMax: '' }) },
    insuranceRequired && { key: 'insurance', label: u('tracking.insuranceRequired', 'Insurance'), clear: () => update({ insuranceRequired: false }) },
    customsRequired && { key: 'customs', label: u('tracking.customsRequired', 'Customs'), clear: () => update({ customsRequired: false }) },
    securityRequired && { key: 'security', label: u('tracking.securityRequired', 'Security'), clear: () => update({ securityRequired: false }) },
  ].filter(Boolean) as Array<{ key: string; label: string; clear: () => void }>;

  return {
    query, setQuery, statusFilter, setStatusFilter, filters, update,
    clearFilters, activeFilters, trackingFilterParams,
  };
}
