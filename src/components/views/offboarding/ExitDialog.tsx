import type { Language } from '../../../types';
import { WorkforceDateField } from '../workforce/WorkforceDateField';
import { useState } from 'react';
import { UserMinus } from 'lucide-react';
import { Label, SectionCard, SelectField, TextareaField } from '../../modals/AddWarehouseModal/fields';
import { EmployeeField, WorkforceDialog } from '../workforce/components';
import type { Copy, Employee } from '../workforce/shared';
import { initialExit, type ExitDraft } from './useOffboarding';

export type ExitOption = { id: string; label: string };

export function ExitDialog({ employees, reasons, types, create, close, lang, t }: {
  lang: Language;
  employees: readonly Employee[];
  reasons: ExitOption[];
  types: ExitOption[];
  create: (draft: ExitDraft) => Promise<'invalid' | 'duplicate' | 'api' | null>;
  close: () => void;
  t: Copy;
}) {
  const [draft, setDraft] = useState(initialExit);
  const [error, setError] = useState('');
  const update = (key: keyof ExitDraft, value: string) => setDraft(current => ({ ...current, [key]: value }));
  const title = t('start', 'Start offboarding');
  const reasonLabel = t('reason', 'Reason');
  const typeLabel = t('type', 'Departure type');

  return (
    <WorkforceDialog id="exit-case" title={title} icon={UserMinus} close={close} error={error} t={t} saveLabel={title}
      submit={async event => {
        event.preventDefault();
        const result = await create(draft);
        if (!result) close();
        else if (result === 'api') setError(t('common.saveError', 'Unable to save changes.'));
        else setError(result === 'duplicate' ? t('duplicate', 'This employee already has an active case.')
          : t('invalid', 'Choose an employee and a last working day on or after the notice date.'));
      }}>
      <SectionCard subtitle="" title={t('caseDetails', 'Case details')} icon={UserMinus}>
        <div className="grid gap-3 sm:grid-cols-2">
          <EmployeeField employees={employees} value={draft.employee} onChange={value => update('employee', value)} t={t} />
          <div>
            <Label required>{reasonLabel}</Label>
            <SelectField aria-label={reasonLabel} value={draft.reason} onChange={event => update('reason', event.target.value)}>
              {reasons.map(reason => <option key={reason.id} value={reason.id}>{reason.label}</option>)}
            </SelectField>
          </div>
          <div>
            <Label required>{typeLabel}</Label>
            <SelectField aria-label={typeLabel} value={draft.type} onChange={event => update('type', event.target.value)}>
              {types.map(type => <option key={type.id} value={type.id}>{type.label}</option>)}
            </SelectField>
          </div>
          <WorkforceDateField label={t('noticeDate', 'Notice date')} lang={lang} mode="date" value={draft.noticeDate}  onChange={value => update('noticeDate', value)} />
          <WorkforceDateField label={t('lastDay', 'Last working day')} lang={lang} mode="date" value={draft.lastDay} required min={draft.noticeDate} onChange={value => update('lastDay', value)} />
          <label className="sm:col-span-2"><Label>{t('common.note', 'Note')}</Label>
            <TextareaField value={draft.note} onChange={value => update('note', value)} />
          </label>
        </div>
      </SectionCard>
    </WorkforceDialog>
  );
}

