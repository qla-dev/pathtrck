import { Box, Gauge, ScanEye, Square, Truck } from 'lucide-react';
import { ui } from '../../i18n';
import type { Language } from '../../types';
import { planningLabels } from '../planning/labels';
import { Card } from '../ui/Card';
import { HeaderStatCard } from '../ui/PageHeader';
import { SegmentedControl } from '../ui/SegmentedControl';
import { fleetCopy } from './fleetCopy';
import { capacityUsedPercent, type FleetLoadTotals } from './FleetCapacitySlider';
import { vehicleTypeIcon, type FleetVehicle } from './FleetVehicleTable';
import type { CargoView, LoadDistribution } from './loadDistribution';
import { useFleetDistribution } from './useFleetDistribution';
import VehiclePreview from './VehiclePreview';

type Props = {
  lang: Language;
  vehicle: FleetVehicle;
  totals: FleetLoadTotals | null;
};

function DistributionGraphic({ data, lang }: { data: LoadDistribution; lang: Language }) {
  const t = fleetCopy(lang);
  const format = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 });
  const label = t('Raspodjela tereta');
  const plan = data.source === 'plan';
  const info = plan ? t('Pozicije iz plana')
    : data.missingWeight ? t('Nedostaje težina')
    : data.weight === null ? t('Podaci o teretu nisu dostupni.')
    : data.units.length ? t('Prikaz po težini') : t('Nema aktivnih tereta.');
  const description = !plan && data.units.length
    ? t('Shematski prikaz prema težini pošiljki. Položaji nisu evidentirani.') : info;

  return (
    <Card className="col-span-full min-w-0 rounded-xl shadow-none @min-[30rem]/foot:col-span-1" contentClassName="flex h-full flex-col justify-center gap-1 px-2.5 py-2">
      <div className="flex items-center justify-between gap-2 text-[10px] font-bold leading-tight">
        <span className="text-slate-600 dark:text-slate-200">{label}</span>
        {data.length && <span className="whitespace-nowrap text-slate-500">{format.format(data.length)} m</span>}
      </div>
      <svg role="img" aria-label={label + ' · ' + description} viewBox="0 0 232 24"
        preserveAspectRatio="none" className="h-5 w-full text-slate-300 dark:text-slate-600">
        <path d="M16 3H7Q2 3 2 8v8q0 5 5 5h9zM6 6v12M16 12h5" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <rect x="20" y="1" width="211" height="22" rx="3" className="fill-slate-50 dark:fill-slate-800" stroke="currentColor" />
        {data.units.map((unit, i) => (
          <rect key={i} x={22 + 207 * unit.x} y={3 + 18 * unit.z}
            width={207 * unit.length} height={18 * unit.width} rx=".8"
            stroke="white" strokeWidth=".65" fill={unit.color}>
            <title>{unit.name} · {format.format(unit.weight)} kg</title>
          </rect>
        ))}
        {!plan && Array.from({ length: 32 }, (_, i) =>
          <path key={i} d={`M${22 + (i + 1) * 207 / 33} 3v18`} stroke="currentColor" strokeWidth=".75" opacity=".7" />)}
      </svg>
      <div className="flex justify-between gap-2 text-[10px] leading-tight text-slate-500 dark:text-slate-400" title={description}>
        <span>{info}</span>
        {data.weight !== null && <span className="whitespace-nowrap font-semibold tabular-nums">{format.format(data.weight)} kg</span>}
      </div>
    </Card>
  );
}

function LoadFooter({ vehicle, lang, data }: Pick<Props, 'vehicle' | 'lang'> & { data: LoadDistribution }) {
  const useLabel = ui(lang, 'tracking.utilisation', 'Utilisation');
  const capacityLabel = ui(lang, 'tracking.capacity', 'Capacity');
  const used = capacityUsedPercent(data.weight ?? undefined, data.payload);
  const capacity = data.source === 'plan' ? new Intl.NumberFormat(lang).format(data.payload) + ' kg' : vehicle.capacity;

  return (
    <footer className="@container/foot shrink-0 border-t border-slate-200 p-2.5 dark:border-slate-800">
      <div className="grid grid-cols-2 items-stretch gap-2 @min-[30rem]/foot:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1.1fr)]">
        <DistributionGraphic data={data} lang={lang} />
        <HeaderStatCard label={useLabel} icon={Gauge} value={used === null ? '—' : `${used}%`}
          className="px-2.5 shadow-none [&>div:first-child]:flex-1"
          description={used !== null && (
            <progress aria-label={useLabel} className="mt-1 block h-1.5 w-full overflow-hidden rounded-full bg-slate-100 [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-slate-100 [&::-webkit-progress-value]:bg-primary dark:bg-slate-800 dark:[&::-webkit-progress-bar]:bg-slate-800"
              value={used} max={100} />
          )}
        />
        <HeaderStatCard label={capacityLabel} icon={Truck} className="px-2.5 shadow-none" value={capacity}
          description={data.source === 'plan' ? fleetCopy(lang)('Sačuvani plan') : vehicle.volume} />
      </div>
    </footer>
  );
}

export function FleetVehicleCommand({ lang, vehicle, totals }: Props) {
  const t = fleetCopy(lang);
  const labels = planningLabels(lang);
  const { data, plan, setSource, view, setMode, allowed } = useFleetDistribution(vehicle, totals);
  const VehicleIcon = vehicleTypeIcon[vehicle.transportType];
  const name = vehicle.systemName || vehicle.plate;
  return <>
    <div className="relative flex h-56 shrink-0 flex-col bg-gradient-to-br from-primary/15 via-slate-50 to-slate-100 dark:via-slate-900 dark:to-slate-950 @min-[42rem]:h-72 @min-[57rem]:min-h-44 @min-[57rem]:flex-1">
      {allowed && (
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1 px-2 pt-2">
          {plan && (
            <div className="mr-auto">
              <SegmentedControl<'plan' | 'active'> label={t('Izvor podataka')} value={data.source} onChange={setSource}
                options={[{ value: 'active', label: t('Aktivni tereti') }, { value: 'plan', label: t('Sačuvani plan') }]} />
            </div>
          )}
          <SegmentedControl<CargoView> iconOnly label={t('Prikaz tereta')} value={view} onChange={setMode}
            options={[
              { value: 'solid', icon: Box, label: labels.walls },
              { value: 'through', icon: ScanEye, label: labels.seeThrough },
              { value: 'open', icon: Square, label: labels.wallsOff },
            ]} />
        </div>
      )}
      <div className="min-h-0 flex-1">
        {vehicle.transportType === 'truck' && vehicle.source
          ? <VehiclePreview vehicle={vehicle.source} cameraPadding={1.14} angle={view === 'solid' ? 'perspective' : 'side'}
              cargoView={view} distribution={allowed ? data : undefined}
              label={`${t('Generički prikaz vozila')} · ${name}`} />
          : <div className="grid h-full place-items-center"><VehicleIcon aria-hidden="true" className="size-20 text-primary/70" /></div>}
      </div>
    </div>
    <LoadFooter vehicle={vehicle} lang={lang} data={data} />
  </>;
}
