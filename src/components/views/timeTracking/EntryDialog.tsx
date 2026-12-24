import type { Language } from '../../../types';
import { WorkforceDateField } from '../workforce/WorkforceDateField';
import { useState } from 'react';
import { Clock3, Truck } from 'lucide-react';
import { Label, SectionCard, TextField } from '../../modals/AddWarehouseModal/fields';
import { IconSelect } from '../../ui/IconSelect';
import { EmployeeField, WorkforceDialog } from '../workforce/components';
import type { Copy, Employee, Vehicle } from '../workforce/shared';
import type { EntryDraft } from './useTimeTracking';

export function VehicleField({ vehicles, value, onChange, t }: {
  vehicles: readonly Vehicle[];
  value: string;
  onChange: (value: string) => void;
  t: Copy;
}) {
  const label = t('vehicle', 'Fleet vehicle');
  const none = t('noVehicle', 'No vehicle');
  return (
    <div>
      <Label>{label}</Label>
      <IconSelect icon={Truck} searchable ariaLabel={label} placeholder={none}
        searchPlaceholder={t('common.search', 'Search')} noResults={t('common.noOptions', 'No options found')}
        value={value} onChange={onChange} options={[
          { value: '', label: none, icon: Truck },
          ...vehicles.map(vehicle => ({ value: String(vehicle.id), label: vehicle.plate, icon: Truck })),
        ]} />
    </div>
  );
}

export function EntryDialog({ initial, title, employees, vehicles, save, close, lang, preview, t }: {
  initial: EntryDraft;
  title: string;
  employees: readonly Employee[];
  vehicles: readonly Vehicle[];
  save: (draft: EntryDraft) => Promise<'time' | 'km' | 'overlap' | 'api' | null>;
  preview: boolean;
  lang: Language;
  close: () => void;
  t: Copy;
}) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const update = (key: keyof EntryDraft, value: string) => setDraft(current => ({ ...current, [key]: value }));

  return (
    <WorkforceDialog id="time-entry" title={title} icon={Clock3} close={close} error={error} t={t}
      submit={async event => {
        event.preventDefault();
        const issue = await save(draft);
        if (!issue) close();
        else setError({
          api: t('common.saveError', 'Unable to save changes.'),
          time: t('invalidTime', 'Choose an employee and an end time after the start.'),
          km: t('invalidKm', 'Choose a vehicle and enter a valid distance.'),
          overlap: t('overlap', 'This employee already has an entry during this time.'),
        }[issue]);
      }}>
      <SectionCard subtitle="" title={t('entryDetails', 'Entry details')} icon={Clock3}>
        <div className="grid gap-3 sm:grid-cols-2">
          <EmployeeField employees={employees} value={draft.employee} onChange={value => update('employee', value)} t={t} />
          <VehicleField vehicles={vehicles} value={draft.vehicle}
            onChange={vehicle => setDraft(current => ({ ...current, vehicle, km: vehicle ? current.km : '' }))} t={t} />
          <WorkforceDateField label={t('start', 'Start')} lang={lang} mode="datetime" value={draft.start} required onChange={value => update('start', value)} />
          <WorkforceDateField label={t('end', 'End')} lang={lang} mode="datetime" value={draft.end} required onChange={value => update('end', value)} />
          <label><Label>{t('distance', 'Distance (km)')}</Label>
            <TextField type="number" min={0} step={preview ? 0.1 : 1} disabled={!draft.vehicle} value={draft.km}
              onChange={event => update('km', event.target.value)} />
          </label>
        </div>
      </SectionCard>
    </WorkforceDialog>
  );
}



