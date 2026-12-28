import type { Language } from '../../types';
import type { FleetRow } from './FleetOperationsPanel';
import { fleetCopy } from './fleetCopy';

const ownershipLabels: Record<string, string> = {
  owned: 'Vlastito',
  rented: 'Rentano',
  leasing: 'Leasing',
  financed: 'Finansirano',
  other: 'Ostalo',
};

export function VehicleSpecifications({ vehicle, lang, showMileage = false }: {
  vehicle: FleetRow;
  lang: Language;
  showMileage?: boolean;
}) {
  const t = fleetCopy(lang);
  const locale = ['bs', 'hr', 'sr'].includes(lang) ? 'hr-HR' : lang === 'de' ? 'de-DE' : 'en-GB';
  const format = (value: unknown, unit: string, divisor = 1) =>
    value == null || value === '' ? '—' : `${(Number(value) / divisor).toLocaleString(locale)} ${unit}`;
  const features = vehicle.features ?? {};
  const ownership = ownershipLabels[vehicle.ownership_type];
  const fields = [
    ['VIN', vehicle.vin || '—'],
    [t('Vlasništvo'), ownership ? t(ownership) : '—'],
    [t('Nosivost i zapremina'), `${format(vehicle.capacity_kg, 'kg')} / ${format(vehicle.capacity_m3, 'm³')}`],
    ...(showMileage ? [[t('Kilometraža'), format(vehicle.last_mileage, 'km')]] : []),
    [t('Homologacijska kategorija'), features.legal_category || '—'],
    [t('Najveća dopuštena masa'), format(features.gross_weight_kg, 't', 1000)],
    [t('Masa vozila iz dokumentacije'), format(features.unladen_weight_kg, 't', 1000)],
    [t('Najveća dopuštena masa skupa'), format(features.gross_combination_weight_kg, 't', 1000)],
    [t('Paletna mjesta'), features.pallet_positions ?? '—'],
    [t('Utovarna dužina'), format(features.cargo_length_m, 'm')],
    [t('Utovarna širina'), format(features.cargo_width_m, 'm')],
    [t('Utovarna visina'), format(features.cargo_height_m, 'm')],
  ];

  return <div className="space-y-3 border-t border-slate-200 pt-3 dark:border-slate-800">
    <dl className="grid grid-cols-2 gap-3 text-xs">
      {fields.map(([label, value]) => <div key={label} className="min-w-0">
        <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
        <dd className="mt-1 break-words font-semibold">{value}</dd>
      </div>)}
    </dl>
    {features.mass_conditions && <p className="whitespace-pre-wrap text-xs text-slate-500">
      {t('Uslovi mase iz dokumentacije')} · {features.mass_conditions}
    </p>}
  </div>;
}
