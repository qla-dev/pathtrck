import { readPlan, type Cargo, type Plan } from '../planning/model';
import type { FleetLoadTotals } from './FleetCapacitySlider';
import type { FleetVehicle } from './FleetVehicleTable';
import { vehicleModelSpec, type VehicleModelData } from './vehicleModelSpec';

export type CargoView = 'solid' | 'through' | 'open';
export type DistributionUnit = Pick<Cargo, 'name' | 'shape' | 'color' | 'weight' | 'length' | 'width' | 'height' | 'x' | 'y' | 'z'>;
export type LoadDistribution = {
  source: 'active' | 'plan';
  units: DistributionUnit[];
  weight: number | null;
  payload: number;
  length?: number;
  missingWeight?: boolean;
};

export function cargoUnit(source: VehicleModelData, spec = vehicleModelSpec(source)) {
  if (spec.body !== 'tractor') return { source, spec, trailer: false };
  // Only a single attached trailer has an unambiguous compartment for a tractor's loads.
  if (spec.trailers !== 1) return null;
  const linked = source.linked_trailers?.[0];
  const trailer = {
    ...linked, linked_trailers: [],
    features: { resource_type: 'semi_trailer', ...(linked?.features ?? {
      body_type: spec.trailerBody, width_m: spec.width, height_m: spec.height,
    }) },
  };
  return { source: trailer, spec: vehicleModelSpec(trailer), trailer: true };
}

export function supportsCargoView(vehicle: FleetVehicle) {
  if (!vehicle.source || vehicle.transportType !== 'truck') return false;
  const unit = cargoUnit(vehicle.source);
  return !!unit && ['box', 'van', 'reefer', 'curtain', 'container', 'flatbed'].includes(unit.spec.body);
}

export function matchingPlan(json: string | null, id: string, plate: string): Plan | null {
  if (!json || json.length > 2_000_000) return null;
  try {
    const plan = readPlan(JSON.parse(json));
    if (!plan?.equipment.truck) return null;
    const e = plan.equipment;
    if (e.vehicleId != null ? String(e.vehicleId) !== id : !plate || plate === '—' || e.registration !== plate) return null;
    return plan;
  } catch { return null; }
}

// Normalise the planner's coordinate system to the illustrative vehicle body.
// Keep x=0 at the cab and z=0 along the same edge as in Load Planning.
export function plannedDistribution({ equipment: e, cargo }: Plan): LoadDistribution {
  const placed = cargo.filter(c => c.placed);
  const height = Math.max(e.height, ...placed.map(c => c.y + c.height));
  return {
    source: 'plan', payload: e.payload, length: e.length,
    weight: placed.reduce((sum, c) => sum + c.weight, 0),
    units: placed.map(c => ({
      name: c.name, shape: c.shape, color: c.color, weight: c.weight,
      x: c.x / e.length, y: c.y / height, z: c.z / e.width,
      length: c.length / e.length, height: c.height / height, width: c.width / e.width,
    })),
  };
}

// Tracking provides mass, not physical positions. These bars and pallets are a visual key
// for the shipment weights only. Never send them to the planner as placements.
export function activeDistribution(loads: FleetLoadTotals | null, id: string, payload: number): LoadDistribution {
  const items = loads?.[id]?.items ?? [];
  if (!loads || items.some(item => item.weightKg == null || item.weightKg < 0)) {
    return { source: 'active', units: [], payload, weight: null, missingWeight: !!loads };
  }
  const weight = items.reduce((sum, item) => sum + (item.weightKg ?? 0), 0);
  const colors = ['#00afe5', '#2474b7', '#18b298', '#6573b9', '#e89137'];
  let x = 0;
  const units = items.filter(item => item.weightKg).map((item, index): DistributionUnit => {
    const length = item.weightKg! / Math.max(weight, payload || 0);
    const start = x;
    x += length;
    return {
      name: item.name, weight: item.weightKg!, shape: 'pallet', color: colors[index % colors.length],
      x: start, y: 0, z: .04, length, height: .73, width: .92,
    };
  });
  return { source: 'active', units, payload, weight };
}
