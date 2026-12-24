import { useState } from 'react';
import { Calculator, Euro, FileSpreadsheet, Plus } from 'lucide-react';
import { WorkforceDateField } from '../workforce/WorkforceDateField';
import { SectionCard } from '../../modals/AddWarehouseModal/fields';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { StatusBadge } from '../../ui/StatusBadge';
import { PageHeader } from '../../ui/PageHeader';
import { RecordTable } from '../../ui/RecordTable';
import { useWorkforceCompany, type WorkforceScope } from '../workforce/api';
import { useWorkforceEmployees } from '../workforce/pickers';
import { WorkforceDataState } from '../workforce/WorkforceDataState';
import { WorkforceDialog } from '../workforce/components';
import { dayKey, formatMonth, workforceCopy, type PeopleProps } from '../workforce/shared';
import { money, PayrollDetail, payrollStatuses, statusTone } from './PayrollDetail';
import { runTotals, usePayroll } from './usePayroll';

export function PayrollView(props: PeopleProps & WorkforceScope) {
  const companyId = useWorkforceCompany(props.companyId);
  const employees = useWorkforceEmployees(props.preview ? 0 : companyId, props.employees);
  return <PayrollScreen key={companyId} {...props} companyId={companyId} employees={employees} />;
}

function PayrollScreen({ lang, employees = [], companyId, preview = false }: PeopleProps & { companyId: number; preview?: boolean }) {
  const t = workforceCopy(lang, 'payroll');
  const data = usePayroll(companyId, preview);
  const [selected, setSelected] = useState('');
  const [dialog, setDialog] = useState(false);
  const [period, setPeriod] = useState(() => dayKey().slice(0, 7));
  const [error, setError] = useState('');
  const ready = preview || Boolean(data.data && !data.error);
  const run = data.runs.find(item => item.id === selected);
  const statuses = payrollStatuses(t);
  const execute = preview ? t('execute', 'Calculate payroll') : t('newRun', 'New payroll run');
  const openRuns = data.runs.filter(item => item.status !== 'paid');
  const currentGross = runTotals(data.runs[0]).gross;

  return (
    <div className="min-w-0 space-y-3">
      <PageHeader icon={Euro} tone="emerald" title={t('title', 'Payroll')}
        subtitle={t('subtitle', 'Payroll runs and per-employee wage breakdowns')}
        actions={<Button className="gap-1.5" disabled={!ready} onClick={() => { setError(''); setDialog(true); }}><Plus size={15} />{execute}</Button>}
        stats={[
          { label: t('openRuns', 'Open runs'), value: openRuns.length, icon: Calculator },
          { label: t('paid', 'Paid'), value: data.runs.length - openRuns.length, icon: FileSpreadsheet },
          { label: t('latestGross', 'Latest run gross'), value: money(lang, currentGross), icon: Euro },
        ]} />
      {!ready ? <WorkforceDataState companyId={companyId} loading={data.loading} error={data.error} retry={data.refresh} t={t} />
        : run ? <PayrollDetail key={run.id} run={run} employees={employees} preview={preview} busy={data.busy} lang={lang} t={t}
          close={() => setSelected('')} advance={data.advance} execute={() => data.execute(run)}
          save={(employee, wages) => data.saveEmployee(run, employee, wages)} /> : (
        <Card className="shadow-none" contentClassName="p-0" icon={FileSpreadsheet}
          title={`${t('runs', 'Payroll runs')} (${data.runs.length})`}>
          <RecordTable rows={data.runs} minWidth="min-w-[540px]" empty={t('noRuns', 'No payroll runs yet.')} columns={[
            { key: 'period', header: t('period', 'Period'), render: row => formatMonth(lang, row.period) },
            { key: 'employees', header: t('employees', 'Employees'), align: 'right', render: row => row.employees.length },
            { key: 'gross', header: t('gross', 'Gross pay'), align: 'right', render: row => money(lang, runTotals(row).gross) },
            { key: 'status', header: t('common.status', 'Status'), render: row => <StatusBadge tone={statusTone[row.status]}>{statuses[row.status]}</StatusBadge> },
            { key: 'actions', header: t('common.actions', 'Actions'), render: row => <Button size="sm" variant="outline"
              onClick={() => setSelected(row.id)}>{t('common.open', 'Open')}</Button> },
          ]} />
        </Card>
      )}
      {dialog && (
        <WorkforceDialog id="payroll-run" size="sm" title={execute} icon={Calculator} close={() => setDialog(false)} error={error}
          t={t} saveLabel={execute} submit={async event => {
            event.preventDefault();
            if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period) || period > dayKey().slice(0, 7) || data.runs.some(row => row.period === period)) {
              setError(t('invalidPeriod', 'Choose a current or past month that has no payroll run.'));
              return;
            }
            const id = await data.calculate(period);
            if (id) { if (!preview) setSelected(id); setDialog(false); return; }
            setError(t('common.saveError', 'Unable to save changes.'));
          }}>
          <SectionCard subtitle="" icon={Calculator} title={t('runSettings', 'Run settings')}>
            <WorkforceDateField label={t('period', 'Period')} lang={lang} mode="month" value={period} required max={dayKey().slice(0, 7)} onChange={setPeriod} />
          </SectionCard>
        </WorkforceDialog>
      )}
    </div>
  );
}

