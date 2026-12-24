import type { Language } from '../../../types';
import { WorkforceDateField } from '../workforce/WorkforceDateField';
import { useState } from 'react';
import { CalendarDays, Settings2 } from 'lucide-react';
import { Label, SectionCard, SelectField, TextareaField, TextField } from '../../modals/AddWarehouseModal/fields';
import { EmployeeField, WorkforceDialog } from '../workforce/components';
import type { Copy, Employee } from '../workforce/shared';
import { initialRequest, type LeaveDraft, type LeaveType } from './useAbsences';

export function LeaveRequestDialog({ employees, types, nameOf, save, close, lang, t }: {
  lang: Language;
  employees: readonly Employee[];
  types: LeaveType[];
  nameOf: (type: LeaveType) => string;
  save: (draft: LeaveDraft) => Promise<'dates' | 'overlap' | 'api' | null>;
  close: () => void;
  t: Copy;
}) {
  const [draft, setDraft] = useState(() => ({ ...initialRequest(), type: types[0]?.id ?? '' }));
  const [error, setError] = useState('');
  const update = (key: keyof LeaveDraft, value: string) => setDraft(current => ({ ...current, [key]: value }));
  const title = t('newRequest', 'New leave request');
  const typeLabel = t('type', 'Leave type');

  return (
    <WorkforceDialog id="leave-request" title={title} close={close} error={error} t={t}
      submit={async event => {
        event.preventDefault();
        const issue = await save(draft);
        if (!issue) close();
        else if (issue === 'api') setError(t('common.saveError', 'Unable to save changes.'));
        else setError(issue === 'overlap'
          ? t('overlap', 'The employee already has a request covering these dates.')
          : t('invalidRequest', 'Choose an employee and leave type, and enter a range that includes a working day.'));
      }}>
      <SectionCard subtitle="" icon={CalendarDays} title={t('requestDetails', 'Request details')}>
        <div className="grid gap-3 sm:grid-cols-2">
          <EmployeeField employees={employees} value={draft.employee} onChange={value => update('employee', value)} t={t} />
          <div>
            <Label required>{typeLabel}</Label>
            <SelectField aria-label={typeLabel} value={draft.type} onChange={event => update('type', event.target.value)}>
              {types.map(type => <option key={type.id} value={type.id}>{nameOf(type)}</option>)}
            </SelectField>
          </div>
          <WorkforceDateField label={t('common.startDate', 'Start date')} lang={lang} mode="date" value={draft.start} required onChange={value => update('start', value)} />
          <WorkforceDateField label={t('common.endDate', 'End date')} lang={lang} mode="date" value={draft.end} required min={draft.start} onChange={value => update('end', value)} />
          <label className="sm:col-span-2"><Label>{t('common.note', 'Note')}</Label>
            <TextareaField value={draft.note} onChange={value => update('note', value)} />
          </label>
        </div>
      </SectionCard>
    </WorkforceDialog>
  );
}

export function LeaveTypeDialog({ type, nameOf, save, close, t }: {
  type: LeaveType | null;
  nameOf: (type: LeaveType) => string;
  save: (id: string, name: string, allowance: number | null) => Promise<boolean>;
  close: () => void;
  t: Copy;
}) {
  const [name, setName] = useState(type ? nameOf(type) : '');
  const [allowance, setAllowance] = useState(type?.allowance?.toString() ?? '');
  const [error, setError] = useState('');
  return (
    <WorkforceDialog id="leave-type" title={type ? t('editType', 'Edit leave type') : t('newType', 'New leave type')}
      icon={Settings2} close={close} error={error} t={t} submit={async event => {
        event.preventDefault();
        if (!name.trim()) { setError(t('common.enterName', 'Enter a name.')); return; }
        const ok = await save(type?.id ?? '', name, allowance === '' ? null : Number(allowance));
        if (ok) close();
        else setError(t('common.saveError', 'Unable to save changes.'));
      }}>
      <SectionCard subtitle="" icon={Settings2} title={t('typeSettings', 'Leave type settings')}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label><Label required>{t('common.name', 'Name')}</Label>
            <TextField required maxLength={80} value={name} onChange={event => setName(event.target.value)} />
          </label>
          <label><Label>{t('allowanceOptional', 'Annual allowance (blank = unlimited)')}</Label>
            <TextField type="number" min={0} max={366} step={1} value={allowance}
              onChange={event => setAllowance(event.target.value)} />
          </label>
        </div>
      </SectionCard>
    </WorkforceDialog>
  );
}


