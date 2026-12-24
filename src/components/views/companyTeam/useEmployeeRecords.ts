import { useCallback } from 'react';
import type { RequestStatus } from '../absences/useAbsences';
import type { RunStatus } from '../payroll/usePayroll';
import { useWorkforceData, workforceResource } from '../workforce/api';

export type RecordSection = 'absences' | 'timeTracking' | 'shiftPlanner' | 'payroll' | 'offboarding';
type EmployeeRow = { id: number; company_id: number; user_id: number };
type Leave = EmployeeRow & {
  type?: { name: string };
  start_date: string;
  end_date: string;
  days: number;
  status: RequestStatus;
};
type TimeEntry = EmployeeRow & {
  work_date: string;
  started_at?: string;
  ended_at?: string;
  hours: number;
  km?: number;
  vehicle?: { registration_number: string };
};
type Shift = EmployeeRow & {
  work_date: string;
  type?: { name: string; start_time?: string; end_time?: string };
};
type PayItem = EmployeeRow & { payroll_run_id: number; gross: number; deductions: number; net: number };
type PayRun = { id: number; period: string; status: RunStatus };
type Exit = EmployeeRow & { notice_date?: string; last_day?: string; stage: number; status: 'in_progress' | 'completed' | 'cancelled' };

const leaves = workforceResource<Leave>('leave-requests');
const times = workforceResource<TimeEntry>('time-entries');
const shifts = workforceResource<Shift>('shift-assignments');
const payItems = workforceResource<PayItem>('payroll-items');
const payRuns = workforceResource<PayRun>('payroll-runs');
const exits = workforceResource<Exit>('offboarding-cases');

async function loadEmployeeRecords(companyId: number, userId: number, section: RecordSection) {
  const query = { user_id: userId };
  const belongsToEmployee = (row: EmployeeRow) =>
    Number(row.company_id) === companyId && Number(row.user_id) === userId;
  switch (section) {
    case 'absences':
      return { section, rows: (await leaves.list(companyId, query)).filter(belongsToEmployee) } as const;
    case 'timeTracking':
      return { section, rows: (await times.list(companyId, query)).filter(belongsToEmployee) } as const;
    case 'shiftPlanner':
      return { section, rows: (await shifts.list(companyId, query)).filter(belongsToEmployee) } as const;
    case 'offboarding':
      return { section, rows: (await exits.list(companyId, query)).filter(belongsToEmployee) } as const;
    case 'payroll': {
      const items = (await payItems.list(companyId, query)).filter(belongsToEmployee);
      const runs = items.length ? await payRuns.list(companyId) : [];
      const byId = new Map(runs.map(run => [Number(run.id), run]));
      return { section, rows: items.map(item => ({ ...item, run: byId.get(Number(item.payroll_run_id)) })) } as const;
    }
  }
}

export function useEmployeeRecords(companyId: number, userId: number, section: RecordSection) {
  const load = useCallback((company: number) => loadEmployeeRecords(company, userId, section), [userId, section]);
  return useWorkforceData(userId ? companyId : 0, load);
}
