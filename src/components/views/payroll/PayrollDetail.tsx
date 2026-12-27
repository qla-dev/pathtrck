import { useState } from 'react';
import { Calculator, Download, Euro, UsersRound } from 'lucide-react';
import type { Language } from '../../../types';
import { Button } from '../../ui/Button';
import { HeaderButton } from '../../ui/HeaderButton';
import { Card } from '../../ui/Card';
import { Notice } from '../../ui/Notice';
import { HeaderStatCard } from '../../ui/PageHeader';
import { RecordTable } from '../../ui/RecordTable';
import { StatusBadge, type StatusTone } from '../../ui/StatusBadge';
import { Tabs } from '../../ui/Tabs';
import { downloadCsv } from '../accounting/shared';
import { DetailActions } from '../workforce/components';
import { formatMonth, type Copy, type Employee } from '../workforce/shared';
import { WageDialog } from './WageDialog';
import { runTotals, totals, type WageLine, type PayRecord, type PayrollRun, type RunStatus, type WageCategory } from './usePayroll';

export const statusTone: Record<RunStatus, StatusTone> = { draft: 'muted', calculated: 'info', exported: 'warn', paid: 'ok' };
export const payrollStatuses = (t: Copy) => ({
  draft: t('draft', 'Draft'), calculated: t('calculated', 'Calculated'), exported: t('exported', 'Exported'), paid: t('paid', 'Paid'),
});
export const money = (lang: Language, cents: number) => new Intl.NumberFormat(lang ?? 'en', {
  style: 'currency', currency: 'EUR',
}).format(cents / 100);

export function PayrollDetail({ run, employees, preview, busy, lang, t, close, advance, execute, save }: {
  run: PayrollRun;
  employees: readonly Employee[];
  preview: boolean;
  busy: boolean;
  execute: () => Promise<boolean>;
  save: (employee: string, wages: WageLine[]) => Promise<boolean>;
  lang: Language;
  t: Copy;
  close: () => void;
  advance: (id: string, status: 'exported' | 'paid') => Promise<boolean>;
}) {
  const [tab, setTab] = useState<'employees' | 'wages'>('employees');
  const [edit, setEdit] = useState<PayRecord | null | undefined>(undefined);
  const [error, setError] = useState(false);
  const act = async (operation: () => Promise<boolean>) => {
    setError(false);
    if (!(await operation())) setError(true);
  };
  const labels = {
    employees: t('employees', 'Employees'),
    wages: t('wageTypes', 'Wage types (LohnArt)'),
  };
  const status = payrollStatuses(t);
  const categories: Record<WageCategory, string> = {
    base: t('base', 'Base salary'), overtime: t('overtime', 'Overtime'), night: t('night', 'Night allowance'),
    allowance: t('expenses', 'Expense allowance'), tax: t('tax', 'Income tax'), insurance: t('insurance', 'Social insurance'),
  };
  const rows = run.employees.flatMap(person => person.wages.map(line => ({ ...line, id: `${person.id}:${line.code}`, employee: person.name })));
  const amounts = runTotals(run);
  const available = employees.filter(person => !run.employees.some(item => item.id === String(person.id)));

  const exportRun = () => {
    downloadCsv(run.employees.flatMap(person => person.wages.map(line => ({
      Period: run.period, EmployeeId: person.id, LohnArt: line.code,
      Direction: line.cents < 0 ? 'Deduction' : 'Earning', AmountEUR: (Math.abs(line.cents) / 100).toFixed(2),
    }))), `${preview ? 'demo-' : ''}payroll-${run.period}`);
    if (run.status === 'calculated') void act(() => advance(run.id, 'exported'));
  };

  return (
    <div className="space-y-3">
      {error && <Notice tone="bad">{t('common.saveError', 'Unable to save changes.')}</Notice>}
      <DetailActions title={formatMonth(lang, run.period)} icon={Calculator}
        actions={<>
          <HeaderButton variant="outline" onClick={close}>{t('backToRuns', 'Back to runs')}</HeaderButton>
          {run.status === 'draft' ? <>
            <HeaderButton variant="outline" disabled={busy || !available.length} onClick={() => setEdit(null)}>{t('addEmployeeAmounts', 'Add employee amounts')}</HeaderButton>
            <HeaderButton disabled={busy || !run.employees.length} onClick={() => void act(execute)}>{t('execute', 'Calculate payroll')}</HeaderButton>
          </> : (
            <HeaderButton disabled={busy || !rows.length} onClick={exportRun}><Download />{t('export', 'Export LohnArt CSV')}</HeaderButton>
          )}
          {run.status === 'exported' && <HeaderButton disabled={busy} onClick={() => void act(() => advance(run.id, 'paid'))}>{t('markPaid', 'Mark as paid')}</HeaderButton>}
        </>} />
      <div className="grid gap-3 xl:grid-cols-12">
        <Card className="min-w-0 shadow-none xl:col-span-8" contentClassName="p-0"
          tabs={<Tabs<'employees' | 'wages'> label={t('runDetails', 'Run details')} value={tab} onChange={setTab}
            items={[{ value: 'employees', label: labels.employees }, { value: 'wages', label: labels.wages }]} />}>
          {tab === 'employees' ? (
            <RecordTable dense rows={run.employees} minWidth="min-w-[480px]" empty={t('noEmployees', 'No employees in this run.')} columns={[
              { key: 'name', header: t('common.employee', 'Employee') },
              { key: 'gross', header: t('gross', 'Gross pay'), align: 'right', render: row => money(lang, (row.stored ?? totals(row.wages)).gross) },
              { key: 'deductions', header: t('deductions', 'Deductions'), align: 'right', render: row => money(lang, (row.stored ?? totals(row.wages)).deductions) },
              { key: 'net', header: t('net', 'Net pay'), align: 'right', render: row => money(lang, (row.stored ?? totals(row.wages)).net) },
              ...(run.status === 'draft' ? [{
                key: 'actions', header: t('common.actions', 'Actions'), render: (row: PayRecord) => (
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => setEdit(row)}>{t('common.edit', 'Edit')}</Button>
                ),
              }] : []),
            ]} />
          ) : (
            <RecordTable dense rows={rows} minWidth="min-w-[510px]" empty={t('noWages', 'No wage lines in this run.')} columns={[
              { key: 'employee', header: t('common.employee', 'Employee') },
              { key: 'code', header: t('wageCode', 'LohnArt code') },
              { key: 'category', header: t('wageType', 'Wage type'), render: row => row.category ? categories[row.category] : row.code },
              { key: 'cents', header: t('amount', 'Amount'), align: 'right', render: row => money(lang, row.cents) },
            ]} />
          )}
        </Card>
        <Card className="shadow-none xl:col-span-4" title={t('summary', 'Run summary')} icon={UsersRound}>
          <div className="grid gap-3">
            <div><StatusBadge tone={statusTone[run.status]}>{status[run.status]}</StatusBadge></div>
            <HeaderStatCard label={t('gross', 'Gross pay')} value={money(lang, amounts.gross)} icon={Euro} />
            <HeaderStatCard label={t('deductions', 'Deductions')} value={money(lang, amounts.deductions)} icon={Euro} />
            <HeaderStatCard label={t('net', 'Net pay')} value={money(lang, amounts.net)} icon={Euro} />
          </div>
        </Card>
      </div>
      {edit !== undefined && <WageDialog employees={available} existing={edit ?? undefined} categories={categories} save={save} close={() => setEdit(undefined)} t={t} />}
    </div>
  );
}


