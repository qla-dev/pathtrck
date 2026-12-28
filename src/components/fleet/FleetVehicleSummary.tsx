import { MapPin, Package } from 'lucide-react';
import type { ReactNode } from 'react';
import { ui } from '../../i18n';
import type { Language } from '../../types';
import { RoutePreviewMap } from '../maps/RoutePreviewMap';
import { Card } from '../ui/Card';
import { HeaderButton } from '../ui/HeaderButton';
import { RecordTable } from '../ui/RecordTable';
import { fleetCopy } from './fleetCopy';
import type { FleetLoadTotals } from './FleetCapacitySlider';
import type { FleetVehicle } from './FleetVehicleTable';

export function FleetVehicleSummary({ vehicle, lang, totals, onMap, children }: {
  vehicle: FleetVehicle;
  lang: Language;
  totals: FleetLoadTotals | null;
  onMap: (vehicle: FleetVehicle) => void;
  children?: ReactNode;
}) {
  const t = fleetCopy(lang);
  const carried = totals?.[vehicle.id];
  const format = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 });
  const plate = vehicle.plate || vehicle.systemName;
  const mapLabel = ui(lang, 'fleet.openVehicleMap', 'Open vehicle map');
  const weight = totals ? `${format.format(carried?.weightKg ?? 0)} kg` : undefined;

  return (
    <aside className="grid min-h-0 min-w-0 content-start gap-3 @min-[42rem]:col-span-2 @min-[42rem]:grid-cols-2 @min-[57rem]:col-span-1 @min-[57rem]:grid-cols-1 @min-[57rem]:auto-rows-max @min-[57rem]:overflow-y-auto @min-[57rem]:overscroll-contain">
      <Card className="shadow-none" title={t('Posljednja lokacija')} icon={MapPin}
        headerClassName="flex-nowrap gap-2"
        headerAction={vehicle.location && (
          <HeaderButton iconOnly variant="outline" aria-label={mapLabel} title={mapLabel}
            onClick={() => onMap(vehicle)}><MapPin /></HeaderButton>
        )}
        contentClassName={vehicle.location ? 'bg-slate-900 p-0' : 'p-3'}>
        {vehicle.location ? (
          <>
            <div className="relative isolate">
              <RoutePreviewMap
                className="h-40 rounded-none border-0 bg-slate-800"
                stops={[{ label: plate, position: vehicle.location, kind: 'delivery', icon: MapPin }]}
                legs={[]}
                interactive={false}
              />
            </div>
            <p className="px-3 py-2 text-xs tabular-nums text-slate-200">
              {vehicle.location.map(coordinate => coordinate.toFixed(4)).join(', ')}
            </p>
          </>
        ) : (
          <p className="rounded-xl bg-slate-50 px-3 py-5 text-center text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            {t('Lokacija nije evidentirana.')}
          </p>
        )}
      </Card>
      <Card className="shadow-none" title={totals ? `${t('Aktivni tereti')} (${carried?.loads ?? 0})` : t('Aktivni tereti')}
        subtitle={weight} icon={Package} contentClassName="p-0">
        <div className="@max-[57rem]:max-h-56 @max-[57rem]:overflow-y-auto">
          <RecordTable
            dense
            rows={carried?.items ?? []}
            empty={t(totals ? 'Nema aktivnih tereta.' : 'Podaci o teretu nisu dostupni.')}
            columns={[
              { key: 'name', header: ui(lang, 'fleet.load', t('Tereti')), render: item => (
                <span className="block min-w-0 whitespace-normal break-words [overflow-wrap:anywhere]">{item.name}</span>
              ) },
              { key: 'weightKg', header: t('Težina'), align: 'right', render: item => (
                item.weightKg === null ? '—' : `${format.format(item.weightKg)} kg`
              ) },
            ]}
          />
        </div>
      </Card>
      {children && <div className="col-span-full min-w-0">{children}</div>}
    </aside>
  );
}
