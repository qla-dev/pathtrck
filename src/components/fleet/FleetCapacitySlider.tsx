import { IconTile } from '../ui/IconTile';
import { Truck } from 'lucide-react';
import type { Language } from '../../types';
import { ui } from '../../i18n';
import { cn } from '../../lib/cn';
import { ScrollableRow } from '../modals/PostLoadModal/ScrollableRow';
import { Card } from '../ui/Card';

type CapacityVehicle = {
  id: string;
  plate: string;
  systemName: string;
  capacityKg: number;
};

export type FleetLoadTotals = Record<string, {
  weightKg: number;
  loads: number;
  items: { id: string; name: string; weightKg: number | null }[];
}>;

export function capacityUsedPercent(weightKg: number | undefined, capacityKg: number) {
  if (weightKg === undefined || !Number.isFinite(capacityKg) || capacityKg <= 0) return null;
  return Math.min(100, Math.max(0, Math.round((weightKg / capacityKg) * 100)));
}

export function FleetCapacitySlider({ vehicles, totals, lang }: {
  vehicles: CapacityVehicle[];
  totals: FleetLoadTotals | null;
  lang: Language;
}) {
  const capacityLabel = ui(lang, 'tracking.capacity', 'Capacity');
  if (!vehicles.length) return null;

  return (
    <ScrollableRow standalone>
      <div className="flex gap-2">
        {vehicles.map(vehicle => {
          const name = vehicle.plate || vehicle.systemName;
          const weightKg = totals ? totals[vehicle.id]?.weightKg ?? 0 : undefined;
          const used = capacityUsedPercent(weightKg, vehicle.capacityKg);
          const details = used === null
            ? capacityLabel
            : `${capacityLabel} ${weightKg?.toLocaleString()} / ${vehicle.capacityKg.toLocaleString()} kg`;

          return (
            <Card key={vehicle.id} className="h-12 w-52 shrink-0 snap-start rounded-xl shadow-none"
              contentClassName="flex h-full items-center gap-2 px-3 py-2">
              <IconTile className="size-7">
                <Truck className="h-4 w-4" aria-hidden="true" />
              </IconTile>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex min-w-0 items-center justify-between gap-2 leading-none" title={details}>
                  <span className="truncate text-xs font-bold text-slate-800 dark:text-slate-100" title={name}>{name}</span>
                  <span className="shrink-0 text-[11px] font-bold tabular-nums text-slate-500 dark:text-slate-400">
                    {used === null ? '—' : `${used}%`}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                  role={used === null ? undefined : 'progressbar'}
                  aria-label={used === null ? undefined : `${name} ${capacityLabel}`}
                  aria-valuenow={used ?? undefined}
                  aria-valuetext={used === null ? undefined : details}>
                  <div className={cn('h-full rounded-full', (used ?? 0) >= 90 ? 'bg-red-500' : (used ?? 0) >= 70 ? 'bg-amber-500' : 'bg-primary')}
                    style={{ width: `${used ?? 0}%` }} />
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </ScrollableRow>
  );
}
