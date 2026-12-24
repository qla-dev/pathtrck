import type { Language } from '../../../types';
import { WorkforceDateField } from '../workforce/WorkforceDateField';
import { useState } from 'react';
import { CalendarDays, Clock3 } from 'lucide-react';
import { Label, SectionCard, SelectField, TextField } from '../../modals/AddWarehouseModal/fields';
import { Button } from '../../ui/Button';
import { EmployeeField, WorkforceDialog } from '../workforce/components';
import type { Copy, Employee } from '../workforce/shared';
import type { Assignment, ShiftType } from './useShiftPlanner';

export function AssignmentDialog({ initial, employees, types, nameOf, save, remove, close, lang, t }: {
  lang: Language;
  initial: Assignment;
  employees: readonly Employee[];
  types: ShiftType[];
  nameOf: (type: ShiftType) => string;
  save: (next: Assignment) => Promise<'required' | 'overlap' | 'api' | null>;
  remove?: () => Promise<boolean>;
  close: () => void;
  t: Copy;
}) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState('');
  const label = t('shiftType', 'Shift type');

  return (
    <WorkforceDialog id="shift-assignment" title={remove ? t('editShift', 'Edit shift') : t('assign', 'Assign shift')}
      close={close} error={error} t={t} submit={async event => {
        event.preventDefault();
        const result = await save(draft);
        if (!result) close();
        else if (result === 'api') setError(t('common.saveError', 'Unable to save changes.'));
        else setError(result === 'overlap' ? t('overlap', 'This shift overlaps another assignment for the employee.')
          : t('required', 'Choose an employee, a date and a shift type.'));
      }}>
      <SectionCard subtitle="" icon={CalendarDays} title={t('assignmentDetails', 'Assignment details')}
        action={remove && <Button size="sm" type="button" variant="outline" onClick={async () => {
          if (await remove()) close();
          else setError(t('common.saveError', 'Unable to save changes.'));
        }}>
          {t('removeShift', 'Remove shift')}
        </Button>}>
        <div className="grid gap-3 sm:grid-cols-2">
          {remove ? (
            <div><Label>{t('common.employee', 'Employee')}</Label><p className="text-sm">{employees.find(person => String(person.id) === draft.employee)?.name}</p></div>
          ) : <EmployeeField employees={employees} value={draft.employee}
            onChange={employee => setDraft(current => ({ ...current, employee }))} t={t} />}
          <WorkforceDateField label={t('common.date', 'Date')} lang={lang} mode="date" value={draft.day} required disabled={Boolean(remove)} onChange={day => setDraft(current => ({ ...current, day }))} />
          <div>
            <Label required>{label}</Label>
            <SelectField aria-label={label} value={draft.type} onChange={event => setDraft(current => ({ ...current, type: event.target.value }))}>
              {types.map(type => <option key={type.id} value={type.id}>{nameOf(type)}</option>)}
            </SelectField>
          </div>
        </div>
      </SectionCard>
    </WorkforceDialog>
  );
}

export function ShiftTypeDialog({ initial, nameOf, save, close, lang, t }: {
  lang: Language;
  initial: ShiftType | null;
  nameOf: (type: ShiftType) => string;
  save: (next: ShiftType) => Promise<'duplicate' | 'inUse' | 'api' | null>;
  close: () => void;
  t: Copy;
}) {
  const [draft, setDraft] = useState<ShiftType>(initial ? { ...initial, name: nameOf(initial) } : { id: '', name: '', start: '08:00', end: '16:00' });
  const [error, setError] = useState('');
  const update = (key: keyof ShiftType, value: string) => setDraft(current => ({ ...current, [key]: value }));

  return (
    <WorkforceDialog id="shift-type" title={initial ? t('editType', 'Edit shift type') : t('newType', 'New shift type')}
      icon={Clock3} close={close} error={error} t={t} submit={async event => {
        event.preventDefault();
        if (!draft.name.trim() || draft.start === draft.end) {
          setError(t('invalidType', 'Enter a name and different start and end times.'));
          return;
        }
        const result = await save({ ...draft, name: draft.name.trim() });
        if (!result) close();
        else if (result === 'api') setError(t('common.saveError', 'Unable to save changes.'));
        else setError(result === 'duplicate' ? t('duplicate', 'A shift type with this name already exists.')
          : t('typeInUse', 'This shift type is assigned. Create another type to use different hours.'));
      }}>
      <SectionCard subtitle="" icon={Clock3} title={t('typeSettings', 'Shift type settings')}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="sm:col-span-2"><Label required>{t('common.name', 'Name')}</Label>
            <TextField required maxLength={80} value={draft.name} onChange={event => update('name', event.target.value)} />
          </label>
          <WorkforceDateField label={t('startTime', 'Start time')} lang={lang} mode="time" value={draft.start} required onChange={value => update('start', value)} />
          <WorkforceDateField label={t('endTime', 'End time')} lang={lang} mode="time" value={draft.end} required onChange={value => update('end', value)} />
        </div>
      </SectionCard>
    </WorkforceDialog>
  );
}


