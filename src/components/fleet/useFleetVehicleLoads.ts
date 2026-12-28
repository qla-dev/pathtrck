import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import type { FleetLoadTotals } from './FleetCapacitySlider';

export function useFleetVehicleLoads(scopeKey: string) {
  const [totals, setTotals] = useState<FleetLoadTotals | null>(null);

  useEffect(() => {
    let active = true;
    setTotals(null);
    void (async () => {
      try {
        const next: FleetLoadTotals = {};
        for (let page = 1; active; page += 1) {
          const response = await api.loads.list({
            per_page: 500, page, tracking: true, statuses: 'in_delivery', for_storage: false,
          });
          if (!active) return;
          for (const load of response.data) {
            const vehicleId = String(load.vehicle_id || '');
            if (!vehicleId) continue;

            const current = next[vehicleId] ??= { weightKg: 0, loads: 0, items: [] };
            const id = String(load.id ?? '');
            const rawWeight = Number(load.weight_kg);
            const weightKg = load.weight_kg == null || load.weight_kg === '' || !Number.isFinite(rawWeight) ? null : rawWeight;
            current.weightKg += weightKg ?? 0;
            current.loads += 1;
            current.items.push({
              id: id || `${page}-${current.loads}`,
              name: String(load.title || load.cargo_type || (id ? `#${id}` : '—')),
              weightKg,
            });
          }
          if (page >= (response.meta?.last_page ?? 1) || !response.data.length) break;
        }
        if (active) setTotals(next);
      } catch {
        // The overview can still show vehicle details when the load query fails.
      }
    })();
    return () => { active = false; };
  }, [scopeKey]);

  return totals;
}
