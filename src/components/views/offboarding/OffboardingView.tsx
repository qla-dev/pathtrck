import { useState } from 'react';
import { CalendarClock, CircleCheck, ClipboardList, Plus, UserMinus } from 'lucide-react';
import { Button } from '../../ui/Button';
import { HeaderButton } from '../../ui/HeaderButton';
import { Card } from '../../ui/Card';
import { PageHeader } from '../../ui/PageHeader';
import { RecordTable } from '../../ui/RecordTable';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { StatusBadge } from '../../ui/StatusBadge';
import { useWorkforceCompany, type WorkforceScope } from '../workforce/api';
import { useWorkforceEmployees } from '../workforce/pickers';
import { WorkforceDataState } from '../workforce/WorkforceDataState';
import { SearchField } from '../workforce/components';
import { dayKey, employeeName, formatDay, workforceCopy, type PeopleProps } from '../workforce/shared';
import { ExitDialog } from './ExitDialog';
import { ExitDetail, statusTone } from './ExitDetail';
import { useOffboarding, type ExitStatus } from './useOffboarding';

export function OffboardingView(props: PeopleProps & WorkforceScope) {
  const companyId = useWorkforceCompany(props.companyId);
  const employees = useWorkforceEmployees(props.preview ? 0 : companyId, props.employees);
  return <OffboardingScreen key={companyId} {...props} companyId={companyId} employees={employees} />;
}

function OffboardingScreen({ lang, employees = [], companyId, preview = false }: PeopleProps & { companyId: number; preview?: boolean }) {
  const t = workforceCopy(lang, 'offboarding');
  const stages = [
    t('noticeStage', 'Notice logged'), t('handoverStage', 'Handover and equipment'),
    t('accessStage', 'Access revoked'), t('payrollStage', 'Final payroll'), t('exitStage', 'Exit complete'),
  ];
  const checklist = [
    { id: 'vehicle', label: t('returnVehicle', 'Return vehicle and fuel card') },
    { id: 'keys', label: t('returnKeys', 'Return keys, badge and phone') },
    { id: 'access', label: t('revokeAccess', 'Revoke app and email access') },
    { id: 'property', label: t('property', 'Collect company property') },
    { id: 'time', label: t('approveTime', 'Approve final time and expenses') },
    { id: 'pay', label: t('settlement', 'Review final payroll and settlement') },
    { id: 'hrms', label: t('hrms', 'Confirm HR system deregistration') },
    { id: 'interview', label: t('interview', 'Hold exit interview') },
    { id: 'archive', label: t('archive', 'Archive documents') },
  ];
  const reasons = [
    { id: 'resignation', label: t('resignation', 'Resignation') },
    { id: 'dismissal', label: t('dismissal', 'Dismissal') },
    { id: 'contract', label: t('contractEnd', 'End of fixed-term contract') },
    { id: 'mutual', label: t('mutual', 'Mutual termination') },
    { id: 'retirement', label: t('retirement', 'Retirement') },
    { id: 'probation', label: t('probation', 'Probation failure') },
  ];
  const types = [
    { id: 'voluntary', label: t('voluntary', 'Voluntary') },
    { id: 'involuntary', label: t('involuntary', 'Involuntary') },
  ];
  const statuses = {
    all: t('common.all', 'All'), active: t('inProgress', 'In progress'),
    completed: t('common.completed', 'Completed'), cancelled: t('cancelled', 'Cancelled'),
  };
  const data = useOffboarding(stages.length, companyId, preview);
  const ready = preview || Boolean(data.data && !data.error);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ExitStatus | 'all'>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const today = dayKey();
  const active = data.cases.filter(row => row.status === 'active');
  const personName = (row: typeof data.cases[number]) => row.employeeName || employeeName(employees, row.employee);
  const visible = data.cases.filter(row => (status === 'all' || row.status === status)
    && personName(row).toLocaleLowerCase(lang ?? 'en').includes(search.trim().toLocaleLowerCase(lang ?? 'en')));
  const start = t('start', 'Start offboarding');
  const selected = data.activeCase;

  return (
    <div className="min-w-0 list-fill space-y-3">
      <PageHeader icon={UserMinus} title={t('title', 'Offboarding')}
        subtitle={t('subtitle', 'Departures, handovers and exit checklists')}
        actions={<HeaderButton disabled={!ready || !employees.length} onClick={() => setCreateOpen(true)}><Plus />{start}</HeaderButton>}
        stats={[
          { label: statuses.active, value: active.length, icon: ClipboardList },
          { label: t('completedThisYear', 'Completed this year'), value: data.cases.filter(row => row.completedOn?.startsWith(today.slice(0, 4))).length, icon: CircleCheck },
          { label: t('overdue', 'Overdue'), value: active.filter(row => row.lastDay && row.lastDay < today).length, icon: CalendarClock },
          { label: t('total', 'Total cases'), value: data.cases.length, icon: UserMinus },
        ]} />
      {!ready ? <WorkforceDataState companyId={companyId} loading={data.loading} error={data.error} retry={data.refresh} t={t} /> : selected ? (
        <ExitDetail key={selected.id} row={selected} employee={personName(selected)} busy={data.busy}
          reason={reasons.find(reason => reason.id === selected.reason)?.label ?? selected.reason}
          type={types.find(type => type.id === selected.type)?.label ?? selected.type}
          statusLabel={statuses[selected.status]} stages={stages} checklist={checklist}
          close={() => data.setSelected('')} toggle={id => data.toggle(selected.id, id)}
          advance={() => data.advance(selected.id, checklist.map(item => item.id))} cancel={() => data.cancel(selected.id)}
          note={text => data.addNote(selected.id, text)} lang={lang} t={t} />
      ) : (
        <Card className="list-fill shadow-none" contentClassName="p-0" title={`${t('cases', 'Exit cases')} (${visible.length})`}
          headerAction={<div className="flex flex-wrap gap-3">
            <SegmentedControl<ExitStatus | 'all'> wrap value={status} onChange={setStatus} label={t('common.status', 'Status')}
              options={(Object.keys(statuses) as (ExitStatus | 'all')[]).map(value => ({ value, label: statuses[value] }))} />
            <SearchField value={search} onChange={setSearch} t={t} />
          </div>}>
          <RecordTable rows={visible} minWidth="min-w-[700px]" empty={t('noCases', 'No exit cases match these filters.')} columns={[
            { key: 'employee', header: t('common.employee', 'Employee'), render: personName },
            { key: 'reason', header: t('reason', 'Reason'), render: row => reasons.find(reason => reason.id === row.reason)?.label },
            { key: 'lastDay', header: t('lastDay', 'Last working day'), render: row => formatDay(lang, row.lastDay) },
            { key: 'stage', header: t('stage', 'Stage'), render: row => `${row.stage + 1} / ${stages.length} · ${stages[row.stage]}` },
            { key: 'status', header: t('common.status', 'Status'), render: row => <StatusBadge tone={statusTone[row.status]}>{statuses[row.status]}</StatusBadge> },
            { key: 'actions', header: t('common.actions', 'Actions'), render: row => (
              <Button size="sm" variant="outline" onClick={() => data.setSelected(row.id)}>{t('common.open', 'Open')}</Button>
            ) },
          ]} />
        </Card>
      )}
      {createOpen && <ExitDialog lang={lang} employees={employees} reasons={reasons} types={types} create={data.create} close={() => setCreateOpen(false)} t={t} />}
    </div>
  );
}

