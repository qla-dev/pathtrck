import { useMemo, useState, useSyncExternalStore } from 'react';
import { browserPlanKey } from '../planning/model';
import { useWorkspace } from '../workspace/useWorkspace';
import type { FleetLoadTotals } from './FleetCapacitySlider';
import type { FleetVehicle } from './FleetVehicleTable';
import { activeDistribution, matchingPlan, plannedDistribution, supportsCargoView, type CargoView } from './loadDistribution';

function subscribe(refresh: () => void) {
  window.addEventListener('storage', refresh);
  return () => window.removeEventListener('storage', refresh);
}

export function useFleetDistribution(vehicle: FleetVehicle, totals: FleetLoadTotals | null) {
  const { user, companyId } = useWorkspace();
  const allowed = supportsCargoView(vehicle);
  const saved = useSyncExternalStore(subscribe, () => {
    if (!allowed || !user?.id || vehicle.external || (companyId && vehicle.companyId && Number(vehicle.companyId) !== companyId)) return null;
    try { return localStorage.getItem(browserPlanKey(user.id, companyId)); } catch { return null; }
  }, () => null);
  const plan = useMemo(() => {
    const p = matchingPlan(saved, vehicle.id, vehicle.plate);
    return p && plannedDistribution(p);
  }, [saved, vehicle.id, vehicle.plate]);
  const live = useMemo(() => activeDistribution(totals, vehicle.id, vehicle.capacityKg),
    [totals, vehicle.id, vehicle.capacityKg]);
  const [source, setSource] = useState<'active' | 'plan'>('plan');
  const [mode, setMode] = useState<CargoView>();
  const data = plan && source === 'plan' ? plan : live;
  const view: CargoView = allowed ? mode ?? (data.units.length ? 'through' : 'solid') : 'solid';
  return { data, plan, setSource, view, setMode, allowed };
}
