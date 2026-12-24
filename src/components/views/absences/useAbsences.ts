import { useState } from 'react';
import type { StatusTone } from '../../ui/StatusBadge';
import { useWorkforceData, workforceResource } from '../workforce/api';
import { addDays, dayKey } from '../workforce/shared';

export type LeaveType = { id: string; name: string; allowance: number | null };
export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export const absenceStatusTone: Record<RequestStatus, StatusTone> = {
  pending: 'warn', approved: 'ok', rejected: 'bad', cancelled: 'muted',
};
export type LeaveDraft = { employee: string; type: string; start: string; end: string; note: string };
export type LeaveRequest = LeaveDraft & { id: string; status: RequestStatus; employeeName?: string };

export function workingDays(start: string, end: string) {
  if (!start || !end || end < start) return 0;
  const days = Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
  let total = Math.floor(days / 7) * 5;
  const weekday = new Date(start).getUTCDay();
  for (let offset = 0; offset < days % 7; offset++) {
    if ((weekday + offset + 6) % 7 < 5) total++;
  }
  return total;
}

type TypeRecord = { id: number; name: string; default_days: number };
type RequestRecord = { id: number; user_id: number; leave_type_id: number | null; start_date: string; end_date: string;
  reason: string | null; status: RequestStatus; employee?: { name: string } };
const leaveTypes = workforceResource<TypeRecord>('leave-types');
const leaveRequests = workforceResource<RequestRecord>('leave-requests');

async function load(companyId: number) {
  const [types, requests] = await Promise.all([leaveTypes.list(companyId), leaveRequests.list(companyId)]);
  return {
    types: types.map(row => ({ id: String(row.id), name: row.name, allowance: Number(row.default_days) || null })),
    requests: requests.map(row => ({
      id: String(row.id), employee: String(row.user_id), type: String(row.leave_type_id ?? ''),
      start: row.start_date.slice(0, 10), end: row.end_date.slice(0, 10), note: row.reason ?? '',
      status: row.status, employeeName: row.employee?.name,
    })),
  };
}

export function useAbsences(companyId: number, preview: boolean) {
  const remote = useWorkforceData(preview ? 0 : companyId, load);
  const [sampleTypes, setTypes] = useState<LeaveType[]>([
    { id: 'annual', name: '', allowance: 25 },
    { id: 'sick', name: '', allowance: null },
    { id: 'unpaid', name: '', allowance: null },
  ]);
  const [sampleRequests, setRequests] = useState<LeaveRequest[]>([]);
  const types = preview ? sampleTypes : remote.data?.types ?? [];
  const requests = preview ? sampleRequests : remote.data?.requests ?? [];
  const [month, setMonth] = useState(() => dayKey().slice(0, 7));
  const [year, setYear] = useState(() => Number(dayKey().slice(0, 4)));

  function usedDays(employee: string, type: string, year: number) {
    const first = `${year}-01-01`;
    const last = `${year}-12-31`;
    return requests.filter(row => row.employee === employee && row.type === type && row.status === 'approved')
      .reduce((sum, row) => sum + workingDays(row.start > first ? row.start : first, row.end < last ? row.end : last), 0);
  }

  async function create(draft: LeaveDraft) {
    if (!draft.employee || !types.some(type => type.id === draft.type) || !workingDays(draft.start, draft.end)) return 'dates';
    if (requests.some(row => row.employee === draft.employee && (row.status === 'pending' || row.status === 'approved')
      && row.start <= draft.end && row.end >= draft.start)) return 'overlap';
    if (!preview) {
      const ok = await remote.write(company => leaveRequests.create(company, {
        user_id: Number(draft.employee), leave_type_id: Number(draft.type),
        start_date: draft.start, end_date: draft.end, reason: draft.note || null,
      }));
      return ok ? null : 'api';
    }
    const row: LeaveRequest = { ...draft, id: crypto.randomUUID(), status: 'pending' };
    setRequests(current => [row, ...current]);
    return null;
  }

  async function decide(id: string, status: 'approved' | 'rejected') {
    const request = requests.find(row => row.id === id && row.status === 'pending');
    if (!request) return null;
    const allowance = types.find(type => type.id === request.type)?.allowance;
    const startYear = Number(request.start.slice(0, 4));
    const endYear = Number(request.end.slice(0, 4));
    if (status === 'approved' && allowance != null) {
      for (let year = startYear; year <= endYear; year++) {
        const start = year === startYear ? request.start : `${year}-01-01`;
        const end = year === endYear ? request.end : `${year}-12-31`;
        if (usedDays(request.employee, request.type, year) + workingDays(start, end) > allowance) return 'allowance';
      }
    }
    if (!preview) {
      const ok = await remote.write(() => leaveRequests.action(id, status === 'approved' ? 'approve' : 'reject'));
      return ok ? null : 'api';
    }
    setRequests(current => current.map(row => row.id === id && row.status === 'pending' ? { ...row, status } : row));
    return null;
  }

  async function saveType(id: string, name: string, allowance: number | null) {
    if (!preview) {
      const fields = { name: name.trim(), default_days: allowance ?? 0 };
      return remote.write(company => id ? leaveTypes.update(id, fields) : leaveTypes.create(company, fields));
    }
    const type = { id: id || crypto.randomUUID(), name: name.trim(), allowance };
    setTypes(current => id ? current.map(row => row.id === id ? type : row) : [...current, type]);
    return true;
  }

  return { ...remote, types, requests, month, setMonth, year, setYear, usedDays, create, decide, saveType };
}

export const initialRequest = (): LeaveDraft => {
  let start = dayKey();
  while (!workingDays(start, start)) start = addDays(start, 1);
  return { employee: '', type: 'annual', start, end: start, note: '' };
};

