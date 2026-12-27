import { useState } from 'react';
import { CalendarDays, CircleCheck, Clock3, FolderOpen, Plus } from 'lucide-react';
import { Button } from '../../ui/Button';
import { HeaderButton } from '../../ui/HeaderButton';
import { Card } from '../../ui/Card';
import { Notice } from '../../ui/Notice';
import { PageHeader } from '../../ui/PageHeader';
import { RecordTable } from '../../ui/RecordTable';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { StatusBadge } from '../../ui/StatusBadge';
import { PeriodControls, SearchField } from '../workforce/components';
import { employeeName, formatDay, workforceCopy, type PeopleProps } from '../workforce/shared';
import { useWorkforceCompany, type WorkforceScope } from '../workforce/api';
import { useWorkforceEmployees } from '../workforce/pickers';
import { WorkforceDataState } from '../workforce/WorkforceDataState';
import { LeaveCalendar } from './LeaveCalendar';
import { LeaveRequestDialog, LeaveTypeDialog } from './LeaveDialogs';
import { absenceStatusTone, useAbsences, workingDays, type LeaveType, type RequestStatus } from './useAbsences';
type Section = 'requests' | 'balances' | 'calendar' | 'types';

export function AbsencesView(props: PeopleProps & WorkforceScope) {
  const companyId = useWorkforceCompany(props.companyId);
  const employees = useWorkforceEmployees(props.preview ? 0 : companyId, props.employees);
  return <AbsencesScreen key={companyId} {...props} companyId={companyId} employees={employees} />;
}

function AbsencesScreen({ lang, employees = [], companyId, preview = false }: PeopleProps & { companyId: number; preview?: boolean }) {
  const t = workforceCopy(lang, 'absences');
  const data = useAbsences(companyId, preview);
  const ready = preview || Boolean(data.data && !data.error);
  const [section, setSection] = useState<Section>('requests');
  const [status, setStatus] = useState<RequestStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [requestOpen, setRequestOpen] = useState(false);
  const [editType, setEditType] = useState<LeaveType | null | undefined>(undefined);
  const [error, setError] = useState('');

  const labels = {
    requests: t('requests', 'Requests'), balances: t('balances', 'Balances'),
    calendar: t('calendar', 'Calendar'), types: t('types', 'Leave types'),
  };
  const statuses = {
    all: t('common.all', 'All'), pending: t('common.pending', 'Pending'),
    approved: t('common.approved', 'Approved'), rejected: t('common.rejected', 'Rejected'), cancelled: t('common.cancelled', 'Cancelled'),
  };
  const nameOf = (type?: LeaveType) => type?.name || ({
    annual: t('annual', 'Annual leave'), sick: t('sick', 'Sick leave'), unpaid: t('unpaid', 'Unpaid leave'),
  }[type?.id ?? ''] ?? '—');
  const personName = (row: typeof data.requests[number]) => row.employeeName || employeeName(employees, row.employee);
  const review = async (id: string, decision: 'approved' | 'rejected') => {
    setError('');
    const issue = await data.decide(id, decision);
    if (issue === 'allowance') setError(t('insufficientAllowance', 'The employee has too few days remaining for this request.'));
    if (issue === 'api') setError(t('common.saveError', 'Unable to save changes.'));
  };
  const rows = data.requests.filter(row => (status === 'all' || status === row.status)
    && personName(row).toLocaleLowerCase(lang ?? 'en').includes(search.trim().toLocaleLowerCase(lang ?? 'en')));
  const balances = employees.flatMap(employee => data.types.filter(type => type.allowance !== null).map(type => ({
    id: `${employee.id}:${type.id}`, employee: employee.name, type: nameOf(type),
    allowance: type.allowance ?? 0, used: data.usedDays(String(employee.id), type.id, data.year),
  })));

  return (
    <div className="min-w-0 list-fill space-y-3">
      <PageHeader icon={CalendarDays} title={t('title', 'Absences')}
        subtitle={t('subtitle', 'Leave requests, balances and team availability')}
        actions={<>
          <HeaderButton variant="outline" disabled={!ready} onClick={() => setEditType(null)}>
            <Plus />{t('newType', 'New leave type')}
          </HeaderButton>
          <HeaderButton disabled={!ready || !data.types.length || !employees.length} onClick={() => setRequestOpen(true)}>
            <Plus />{t('newRequest', 'New leave request')}
          </HeaderButton>
        </>}
        filters={(Object.keys(labels) as Section[]).map(id => ({ id, label: labels[id] }))}
        activeFilter={section} onFilterChange={value => { setError(''); setSection(value as Section); }}
        stats={[
          { label: statuses.pending, value: data.requests.filter(row => row.status === 'pending').length, icon: Clock3 },
          { label: statuses.approved, value: data.requests.filter(row => row.status === 'approved').length, icon: CircleCheck },
          { label: labels.types, value: data.types.length, icon: FolderOpen },
        ]} />
      {!ready && <WorkforceDataState companyId={companyId} loading={data.loading} error={data.error} retry={data.refresh} t={t} />}
      {error && <Notice tone="bad">{error}</Notice>}
      {ready && section === 'requests' && (
        <Card className="list-fill shadow-none" contentClassName={rows.length ? 'p-0' : undefined} title={`${labels.requests} (${rows.length})`}
          headerAction={<div className="flex flex-wrap gap-3">
            <SegmentedControl<RequestStatus | 'all'> value={status} onChange={setStatus} label={t('common.status', 'Status')} wrap
              options={(Object.keys(statuses) as (RequestStatus | 'all')[]).map(value => ({ value, label: statuses[value] }))} />
            <SearchField value={search} onChange={setSearch} t={t} />
          </div>}>
          <RecordTable rows={rows} empty={t('noRequests', 'No leave requests match these filters.')} minWidth="min-w-[760px]" columns={[
            { key: 'employee', header: t('common.employee', 'Employee'), render: personName },
            { key: 'type', header: t('type', 'Leave type'), render: row => nameOf(data.types.find(type => type.id === row.type)) },
            { key: 'dates', header: t('dates', 'Dates'), render: row => `${formatDay(lang, row.start)} – ${formatDay(lang, row.end)}` },
            { key: 'days', header: t('days', 'Working days'), align: 'right', render: row => workingDays(row.start, row.end) },
            { key: 'note', header: t('common.note', 'Note'), className: 'max-w-52 whitespace-normal break-words' },
            { key: 'status', header: t('common.status', 'Status'), render: row => <StatusBadge tone={absenceStatusTone[row.status]}>{statuses[row.status]}</StatusBadge> },
            { key: 'actions', header: t('common.actions', 'Actions'), render: row => row.status === 'pending' ? (
              <div className="flex justify-end gap-1">
                <Button size="sm" disabled={data.busy} onClick={() => void review(row.id, 'approved')}>
                  {t('common.approve', 'Approve')}
                </Button>
                <Button size="sm" variant="outline" disabled={data.busy} onClick={() => void review(row.id, 'rejected')}>
                  {t('common.reject', 'Reject')}
                </Button>
              </div>
            ) : null },
          ]} />
        </Card>
      )}
      {ready && section === 'balances' && (
        <Card className="list-fill shadow-none" contentClassName="p-0" title={labels.balances}
          headerAction={<PeriodControls t={t} label={String(data.year)} previous={() => data.setYear(data.year - 1)} next={() => data.setYear(data.year + 1)} />}>
          <RecordTable rows={balances} empty={t('noBalances', 'No leave balances are available.')} minWidth="min-w-[540px]" columns={[
            { key: 'employee', header: t('common.employee', 'Employee') },
            { key: 'type', header: t('type', 'Leave type') },
            { key: 'allowance', header: t('allowance', 'Annual allowance'), align: 'right' },
            { key: 'used', header: t('used', 'Used'), align: 'right' },
            { key: 'remaining', header: t('remaining', 'Remaining'), align: 'right', render: row => row.allowance - row.used },
          ]} />
        </Card>
      )}
      {ready && section === 'calendar' && <LeaveCalendar {...data} employees={employees} lang={lang} t={t} />}
      {ready && section === 'types' && (
        <Card className="list-fill shadow-none" contentClassName="p-0" title={labels.types}>
          <RecordTable rows={data.types} empty={t('noTypes', 'No leave types configured.')} columns={[
            { key: 'name', header: t('common.name', 'Name'), render: nameOf },
            { key: 'allowance', header: t('allowance', 'Annual allowance'), align: 'right', render: row => row.allowance ?? t('unlimited', 'Unlimited') },
            { key: 'actions', header: t('common.actions', 'Actions'), render: row => (
              <Button size="sm" variant="outline" onClick={() => setEditType(row)}>{t('common.edit', 'Edit')}</Button>
            ) },
          ]} />
        </Card>
      )}
      {requestOpen && <LeaveRequestDialog lang={lang} employees={employees} types={data.types} nameOf={nameOf} save={data.create} close={() => setRequestOpen(false)} t={t} />}
      {editType !== undefined && <LeaveTypeDialog type={editType} nameOf={nameOf} save={data.saveType} close={() => setEditType(undefined)} t={t} />}
    </div>
  );
}



