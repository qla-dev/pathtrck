import type { Language } from '../../../types';
import { Card } from '../../ui/Card';
import { RecordTable } from '../../ui/RecordTable';
import { StatusBadge } from '../../ui/StatusBadge';
import { absenceStatusTone } from '../absences/useAbsences';
import { statusTone as exitTone } from '../offboarding/ExitDetail';
import { money, payrollStatuses, statusTone as payrollTone } from '../payroll/PayrollDetail';
import { durationText, formatDay, formatMonth, workforceCopy } from '../workforce/shared';
import { useEmployeeRecords, type RecordSection } from './useEmployeeRecords';

type Props = { companyId: number; userId: number; section: RecordSection; lang: Language; title: string; empty: string };

export function TeamMemberRecords({ companyId, userId, section, lang, title, empty }: Props) {
  const { data, loading, error, refresh } = useEmployeeRecords(companyId, userId, section);
  const t = workforceCopy(lang, section);
  const table = {
    dense: true,
    loading,
    error: error ? t('common.loadError', 'Unable to load records.') : undefined,
    empty,
    onRetry: refresh,
  };
  const date = (value?: string) => formatDay(lang, value?.slice(0, 10) ?? '');
  const status = t('common.status', 'Status');
  const pay = (value: number) => money(lang, Math.round(Number(value) * 100));
  const leaveLabels = {
    pending: t('common.pending', 'Pending'), approved: t('common.approved', 'Approved'),
    rejected: t('common.rejected', 'Rejected'), cancelled: t('common.cancelled', 'Cancelled'),
  };
  const exitLabels = {
    in_progress: t('inProgress', 'In progress'), completed: t('common.completed', 'Completed'),
    cancelled: t('cancelled', 'Cancelled'),
  };
  const runLabels = payrollStatuses(t);

  return (
    <Card title={title} className="shadow-none" contentClassName={data?.rows.length ? 'p-0' : undefined}>
      {!data && <RecordTable {...table} rows={[]} columns={[]} />}
      {data?.section === 'absences' && (
        <RecordTable {...table} rows={data.rows} minWidth="min-w-[540px]" columns={[
          { key: 'type', header: t('type', 'Leave type'), render: row => row.type?.name },
          { key: 'start', header: t('common.startDate', 'Start date'), render: row => date(row.start_date) },
          { key: 'end', header: t('common.endDate', 'End date'), render: row => date(row.end_date) },
          { key: 'days', header: t('days', 'Working days'), align: 'right' },
          { key: 'status', header: status, render: row => (
            <StatusBadge tone={absenceStatusTone[row.status]}>{leaveLabels[row.status]}</StatusBadge>
          ) },
        ]} />
      )}
      {data?.section === 'timeTracking' && (
        <RecordTable {...table} rows={data.rows} minWidth="min-w-[560px]" columns={[
          { key: 'work_date', header: t('common.date', 'Date'), render: row => date(row.work_date) },
          { key: 'started_at', header: t('start', 'Start') },
          { key: 'ended_at', header: t('end', 'End') },
          { key: 'workDuration', header: t('workDuration', 'Work duration'), align: 'right', render: row => durationText(Math.round(row.hours * 60)) },
          { key: 'vehicle', header: t('vehicle', 'Fleet vehicle'), render: row => row.vehicle?.registration_number },
          { key: 'km', header: t('distance', 'Distance (km)'), align: 'right' },
        ]} />
      )}
      {data?.section === 'shiftPlanner' && (
        <RecordTable {...table} rows={data.rows} minWidth="min-w-[450px]" columns={[
          { key: 'work_date', header: t('common.date', 'Date'), render: row => date(row.work_date) },
          { key: 'shift', header: t('shiftType', 'Shift type'), render: row => row.type?.name },
          { key: 'start', header: t('startTime', 'Start time'), render: row => row.type?.start_time },
          { key: 'end', header: t('endTime', 'End time'), render: row => row.type?.end_time },
        ]} />
      )}
      {data?.section === 'payroll' && (
        <RecordTable {...table} rows={data.rows} minWidth="min-w-[580px]" columns={[
          { key: 'period', header: t('period', 'Period'), render: row => row.run && formatMonth(lang, row.run.period) },
          { key: 'gross', header: t('gross', 'Gross pay'), align: 'right', render: row => pay(row.gross) },
          { key: 'deductions', header: t('deductions', 'Deductions'), align: 'right', render: row => pay(row.deductions) },
          { key: 'net', header: t('net', 'Net pay'), align: 'right', render: row => pay(row.net) },
          { key: 'status', header: status, render: row => row.run && (
            <StatusBadge tone={payrollTone[row.run.status]}>{runLabels[row.run.status]}</StatusBadge>
          ) },
        ]} />
      )}
      {data?.section === 'offboarding' && (
        <RecordTable {...table} rows={data.rows} minWidth="min-w-[485px]" columns={[
          { key: 'notice_date', header: t('noticeDate', 'Notice date'), render: row => date(row.notice_date) },
          { key: 'last_day', header: t('lastDay', 'Last working day'), render: row => date(row.last_day) },
          { key: 'stage', header: t('stage', 'Stage'), align: 'right' },
          { key: 'status', header: status, render: row => (
            <StatusBadge tone={exitTone[row.status === 'in_progress' ? 'active' : row.status]}>{exitLabels[row.status]}</StatusBadge>
          ) },
        ]} />
      )}
    </Card>
  );
}
