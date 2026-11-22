import { useMemo } from 'react';
import { Truck } from 'lucide-react';
import type { Language } from '../../types';
import { ui } from '../../i18n';
import { api } from '../../services/api';
import { useApiList } from '../../hooks/useApiList';
import { ScrollableRow } from '../modals/PostLoadModal/ScrollableRow';
import type { FleetRow } from './FleetOperationsPanel';

export function FleetCapacitySlider({ company, vehicles, lang }: { company: number; vehicles: FleetRow[]; lang: Language }) {
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const TRUCK_CAPACITY_KG = 48000;
  const loads = useApiList(api.loads.list, { per_page: 500, tracking: true, statuses: 'in_delivery', for_storage: false, profile_company_id: company });
  const activeLoads = loads.items;
  // Capacity is read per vehicle, not as one number for the whole fleet: a truck that is full says
  // nothing about the one standing empty next to it. Loads with no vehicle yet get their own card.
  const fleetCapacity = useMemo(() => {
    const byVehicle = new Map<number, { weightKg: number; loads: number }>();
    let unassignedWeightKg = 0;
    let unassignedLoads = 0;
    activeLoads.forEach((load) => {
      const vehicleId = Number(load.vehicle_id || 0);
      const weightKg = Number(load.weight_kg || 0);
      if (!vehicleId) {
        unassignedWeightKg += weightKg;
        unassignedLoads += 1;
        return;
      }
      const current = byVehicle.get(vehicleId) || { weightKg: 0, loads: 0 };
      byVehicle.set(vehicleId, { weightKg: current.weightKg + weightKg, loads: current.loads + 1 });
    });

    const card = (key: string, title: string, subtitle: string, capacityKg: number, weightKg: number, loads: number) => {
      const usedPercentage = capacityKg > 0 ? Math.min(100, Math.round((weightKg / capacityKg) * 100)) : 0;
      return {
        key, title, subtitle, capacityKg, weightKg, loads,
        usedPercentage,
        remainingPercentage: Math.max(0, 100 - usedPercentage),
      };
    };

    const cards = vehicles.map((vehicle) => {
      const stats = byVehicle.get(Number(vehicle.id)) || { weightKg: 0, loads: 0 };
      const subtitle = [vehicle.make, vehicle.model].filter(Boolean).join(' ') || String(vehicle.vehicle_type || '');
      return card(
        `vehicle-${vehicle.id}`,
        String(vehicle.registration_number || `#${vehicle.id}`),
        subtitle,
        Number(vehicle.capacity_kg || 0) || TRUCK_CAPACITY_KG,
        stats.weightKg,
        stats.loads,
      );
    });

    if (unassignedLoads > 0) {
      cards.push(card(
        'unassigned',
        u('tracking.unassignedFleet', 'No vehicle assigned'),
        u('tracking.unassignedFleetHint', 'Waiting for a vehicle'),
        TRUCK_CAPACITY_KG,
        unassignedWeightKg,
        unassignedLoads,
      ));
    }

    return cards;
  }, [TRUCK_CAPACITY_KG, vehicles, activeLoads, u]);
  if (!fleetCapacity.length) return null;
  return (
    <ScrollableRow className="mb-5">
      <div className="flex gap-3">
        {fleetCapacity.map((vehicle) => (
          <div key={vehicle.key} className="w-[19rem] shrink-0 snap-start rounded-2xl border border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Truck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-black text-slate-900 dark:text-white">{vehicle.title}</p>
                  <p className="truncate text-[11px] text-slate-500">
                    {[vehicle.subtitle, `${vehicle.loads} ${u('tracking.activeLoads', 'active loads')}`].filter(Boolean).join(' · ')}
                  </p>
                </div>
              </div>
              <p className="whitespace-nowrap text-lg font-black text-slate-900 dark:text-white">
                {vehicle.weightKg.toLocaleString()} kg
              </p>
            </div>

            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${vehicle.usedPercentage}%` }} />
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <span className="text-sm font-black text-primary">{vehicle.usedPercentage}%</span> {u('tracking.cargoUsed', 'Cargo')}
              </p>
              <p className="text-right text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <span className="text-sm font-black text-slate-900 dark:text-white">{vehicle.remainingPercentage}%</span> {u('tracking.freeSpace', 'Free space')}
              </p>
            </div>
          </div>
        ))}
      </div>
    </ScrollableRow>
  );
}
