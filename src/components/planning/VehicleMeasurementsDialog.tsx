import { useId, useState } from 'react';
import { Ruler, Truck } from 'lucide-react';
import { Label, SectionCard, TextField } from '../modals/AddWarehouseModal/fields';
import { Button, CancelButton } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import type { FleetVehicle } from './garageFleet';
import type { planningLabels } from './labels';
import { planningRestriction, validEquipment, vehicleEquipment, type Equipment } from './model';

type Props = {
  vehicle: FleetVehicle;
  current: Equipment;
  t: ReturnType<typeof planningLabels>;
  onApply: (equipment: Equipment) => void;
  onClose: () => void;
};

export function VehicleMeasurementsDialog({ vehicle, current, t, onApply, onClose }: Props) {
  const form = useId();
  const [error, setError] = useState('');
  const initial = vehicleEquipment(vehicle);
  const values = current.vehicleId && current.vehicleId === initial.vehicleId ? current : initial;
  const restriction = planningRestriction(vehicle);
  const fields = initial.openTop
    ? ['length', 'width', 'height', 'payload'] as const
    : ['length', 'width', 'height', 'payload', 'doorWidth', 'doorHeight'] as const;

  const confirm = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const equipment = vehicleEquipment({
      ...vehicle,
      capacity_kg: values.get('payload'),
      features: {
        ...(vehicle.features as Record<string, unknown>),
        cargo_length_m: values.get('length'),
        cargo_width_m: values.get('width'),
        cargo_height_m: values.get('height'),
        door_width_m: values.get('doorWidth'),
        door_height_m: values.get('doorHeight'),
      },
    });
    if (!validEquipment(equipment)) {
      const exceeds = (equipment.width && equipment.doorWidth > equipment.width)
        || (equipment.height && equipment.doorHeight > equipment.height);
      setError(exceeds ? t.doorLimit : t.measureLimit);
      return;
    }
    onApply(equipment);
  };

  return <Dialog fullscreen={false} scrollBody icon={Truck} title={initial.registration || t.vehicle}
    subtitle={[vehicle.make, vehicle.model].filter(Boolean).join(' ')} closeLabel={t.close} onClose={onClose}
    footer={<>
      <CancelButton onClick={onClose}>{restriction ? t.close : t.cancel}</CancelButton>
      {!restriction && <Button type="submit" form={form}>{t.useVehicle}</Button>}
    </>}>
    {restriction ? <Notice static tone="warn">{t[restriction]}</Notice> :
      <form id={form} onSubmit={confirm} onChange={() => setError('')} className="space-y-3">
        <SectionCard icon={Ruler} title={t.reviewVehicle} subtitle={t.planOnly}>
          <div className="grid grid-cols-2 gap-3">
            {fields.map(field => (
              <label key={field} className="min-w-0">
                <Label required>{t[field]} ({field === 'payload' ? 'kg' : 'm'})</Label>
                <TextField required name={field} inputMode="decimal" defaultValue={values[field] || ''}
                  placeholder="—" autoFocus={field === fields.find(k => !values[k])} />
              </label>
            ))}
          </div>
        </SectionCard>
        {error && <Notice static tone="bad">{error}</Notice>}
      </form>}
  </Dialog>;
}
