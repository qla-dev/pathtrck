import { useMemo } from 'react';
import { LoaderCircle, Truck } from 'lucide-react';
import { Label } from '../modals/AddWarehouseModal/fields';
import { IconSelect } from '../ui/IconSelect';
import { Notice } from '../ui/Notice';
import type { FleetVehicle } from './garageFleet';
import type { planningLabels } from './labels';
import { validEquipment, vehicleEquipment, planningRestriction, type Equipment } from './model';
import type { usePlanningFleet } from './usePlanningFleet';

type Props = ReturnType<typeof usePlanningFleet> & {
  t: ReturnType<typeof planningLabels>;
  equipment: Equipment;
  onSelect: (vehicle: FleetVehicle) => void;
  onDefault: () => void;
};

export function PlanningFleetNotice({ vehicles, state, t }: Pick<Props, 'vehicles' | 'state' | 't'>) {
  if (state === 'loading') return <LoaderCircle className="size-5 animate-spin text-primary" role="status" aria-label={t.vehicle} />;
  if (state === 'error') return <Notice static tone="warn">{t.fleetFailed}</Notice>;
  return vehicles.length ? null : <Notice static>{t.noVehicles}</Notice>;
}

export function PlanningVehiclePicker({vehicles, state, t, equipment, onSelect, onDefault}: Props) {
  const selected = equipment.vehicleId ?? vehicles.find(v => equipment.registration && v.registration_number === equipment.registration)?.id;
  const options = useMemo(() => [
    {value: 'ltl', label: t.boxTruck, icon: Truck},
    ...vehicles.map(vehicle => {
      const incomplete = String(selected) !== String(vehicle.id) && !planningRestriction(vehicle) && !validEquipment(vehicleEquipment(vehicle));
      const model = [vehicle.make, vehicle.model].filter(Boolean).join(' ');
      const label = [vehicle.registration_number, model, incomplete && t.checkVehicle].filter(Boolean).join(' · ');
      return {value: String(vehicle.id), label, icon: Truck};
    }),
  ], [vehicles, t, selected]);
  const choose = (value: string) => {
    if (value === 'ltl') return onDefault();
    const vehicle = vehicles.find(v => String(v.id) === value);
    if (vehicle) onSelect(vehicle);
  };
  return <>
    <div>
      <Label>{t.vehicle}</Label>
      <IconSelect searchable icon={Truck} options={options} onChange={choose}
        ariaLabel={t.vehicle} placeholder={equipment.registration || t.vehicle}
        searchPlaceholder={t.vehicleSearch} noResults={t.noVehicles}
        value={equipment.truck ? String(selected ?? (equipment.registration ? '' : 'ltl')) : ''} />
    </div>
    <PlanningFleetNotice vehicles={vehicles} state={state} t={t} />
  </>;
}
