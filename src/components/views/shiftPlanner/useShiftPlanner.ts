import { useState } from 'react';
import { useWorkforceData, workforceResource } from '../workforce/api';
import { addDays, dayKey, monday } from '../workforce/shared';

export type ShiftType = { id: string; name: string; start: string; end: string };
export type Assignment = { id?: string; employee: string; day: string; type: string };

type TypeRow = { id: number; name: string; start_time: string | null; end_time: string | null };
type AssignmentRow = { id: number; user_id: number; work_date: string; shift_type_id: number | null };
const typeResource = workforceResource<TypeRow>('shift-types');
const assignmentResource = workforceResource<AssignmentRow>('shift-assignments');

async function load(company: number) {
  const [types, assignments] = await Promise.all([typeResource.list(company), assignmentResource.list(company)]);
  return {
    types: types.map(row => ({ id: String(row.id), name: row.name, start: row.start_time ?? '', end: row.end_time ?? '' })),
    assignments: assignments.map(row => ({
      id: String(row.id), employee: String(row.user_id), day: row.work_date.slice(0, 10), type: String(row.shift_type_id ?? ''),
    })),
  };
}

export function useShiftPlanner(companyId: number, preview: boolean) {
  const remote = useWorkforceData(preview ? 0 : companyId, load);
  const [week, setWeek] = useState(() => monday(dayKey()));
  const [sampleTypes, setTypes] = useState<ShiftType[]>([
    { id: 'morning', name: '', start: '06:00', end: '14:00' },
    { id: 'afternoon', name: '', start: '14:00', end: '22:00' },
    { id: 'night', name: '', start: '22:00', end: '06:00' },
  ]);
  const [sampleAssignments, setAssignments] = useState<Assignment[]>([]);
  const types = preview ? sampleTypes : remote.data?.types ?? [];
  const assignments = preview ? sampleAssignments : remote.data?.assignments ?? [];
  const days = Array.from({ length: 7 }, (_, index) => addDays(week, index));
  const weekAssignments = assignments.filter(row => row.day >= week && row.day <= days[6]);

  async function assign(next: Assignment) {
    const shift = types.find(type => type.id === next.type);
    if (!next.employee || !next.day || !shift?.start || !shift.end) return 'required';
    const bounds = (day: string, type: ShiftType) => [
      `${day}T${type.start}`,
      `${type.end <= type.start ? addDays(day, 1) : day}T${type.end}`,
    ];
    const [start, end] = bounds(next.day, shift);
    const clash = assignments.some(row => {
      if (row.employee !== next.employee || row.day === next.day) return false;
      const type = types.find(item => item.id === row.type);
      if (!type?.start || !type.end) return false;
      const [otherStart, otherEnd] = bounds(row.day, type);
      return start < otherEnd && end > otherStart;
    });
    if (clash) return 'overlap';
    if (!preview) {
      const existing = assignments.find(row => row.employee === next.employee && row.day === next.day);
      const fields = { user_id: Number(next.employee), shift_type_id: Number(next.type), work_date: next.day };
      const ok = await remote.write(company => existing?.id
        ? assignmentResource.update(existing.id, fields)
        : assignmentResource.create(company, fields));
      if (!ok) return 'api';
      setWeek(monday(next.day));
      return null;
    }
    setAssignments(current => [...current.filter(row => row.employee !== next.employee || row.day !== next.day), next]);
    setWeek(monday(next.day));
    return null;
  }

  async function remove(employee: string, day: string) {
    if (!preview) {
      const existing = assignments.find(row => row.employee === employee && row.day === day);
      return existing?.id ? remote.write(() => assignmentResource.remove(existing.id!)) : false;
    }
    setAssignments(current => current.filter(row => row.employee !== employee || row.day !== day));
    return true;
  }

  async function saveType(next: ShiftType) {
    if (types.some(type => type.id !== next.id && type.name && type.name.toLowerCase() === next.name.toLowerCase())) return 'duplicate';
    const current = types.find(type => type.id === next.id);
    if (current && assignments.some(row => row.type === next.id)
      && (current.start !== next.start || current.end !== next.end)) return 'inUse';
    if (!preview) {
      const fields = { name: next.name, start_time: next.start, end_time: next.end };
      const ok = await remote.write(company => next.id ? typeResource.update(next.id, fields) : typeResource.create(company, fields));
      return ok ? null : 'api';
    }
    if (next.id) {
      setTypes(rows => rows.map(row => row.id === next.id ? next : row));
    } else {
      const type = { ...next, id: crypto.randomUUID() };
      setTypes(rows => [...rows, type]);
    }
    return null;
  }

  return { ...remote, week, setWeek, days, types, assignments: weekAssignments, assign, remove, saveType };
}

