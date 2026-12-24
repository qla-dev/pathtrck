import { useState } from 'react';
import { Euro } from 'lucide-react';
import { Label, SectionCard, TextField } from '../../modals/AddWarehouseModal/fields';
import { EmployeeField, WorkforceDialog } from '../workforce/components';
import type { Copy, Employee } from '../workforce/shared';
import { totals, wageDefinitions, type PayRecord, type WageCategory, type WageLine } from './usePayroll';

export function WageDialog({ employees, existing, categories, save, close, t }: {
  employees: readonly Employee[];
  existing?: PayRecord;
  categories: Record<WageCategory, string>;
  save: (employee: string, wages: WageLine[]) => Promise<boolean>;
  close: () => void;
  t: Copy;
}) {
  const [employee, setEmployee] = useState(existing?.id ?? '');
  const [amounts, setAmounts] = useState<Partial<Record<WageCategory, string>>>(() => Object.fromEntries(
    wageDefinitions.flatMap(({ code, category }) => {
      const line = existing?.wages.find(item => item.code === code);
      return line ? [[category, String(Math.abs(line.cents) / 100)]] : [];
    }),
  ));
  const [error, setError] = useState('');
  const title = existing ? t('editEmployeeAmounts', 'Edit employee amounts') : t('addEmployeeAmounts', 'Add employee amounts');

  return (
    <WorkforceDialog id="payroll-wages" title={title} icon={Euro} close={close} error={error} t={t}
      submit={async event => {
        event.preventDefault();
        const unchanged = existing?.wages.filter(line => !wageDefinitions.some(item => item.code === line.code)) ?? [];
        const lines = [...unchanged, ...wageDefinitions.flatMap(definition => {
          const value = Math.round(Number(amounts[definition.category] ?? 0) * 100);
          const sign = definition.category === 'tax' || definition.category === 'insurance' ? -1 : 1;
          return value > 0 ? [{ ...definition, cents: sign * value }] : [];
        })];
        if (!employee || !lines.length || totals(lines).net < 0) {
          setError(t('invalidAmounts', 'Choose an employee and enter wage amounts that leave a non-negative net total.'));
          return;
        }
        if (await save(employee, lines)) close();
        else setError(t('common.saveError', 'Unable to save changes.'));
      }}>
      <SectionCard icon={Euro} title={t('wageTypes', 'Wage types (LohnArt)')} subtitle="">
        <div className="space-y-3">
          {existing ? <div><Label>{t('common.employee', 'Employee')}</Label><p className="text-sm">{existing.name}</p></div>
            : <EmployeeField employees={employees} value={employee} onChange={setEmployee} t={t} />}
          <div className="grid gap-3 sm:grid-cols-2">
            {wageDefinitions.map(({ code, category }) => (
              <label key={code}>
                <Label>{categories[category]} (EUR)</Label>
                <TextField type="number" min={0} max={9999999999} step={0.01} value={amounts[category] ?? ''}
                  onChange={event => setAmounts(previous => ({ ...previous, [category]: event.target.value }))} />
              </label>
            ))}
          </div>
        </div>
      </SectionCard>
    </WorkforceDialog>
  );
}
