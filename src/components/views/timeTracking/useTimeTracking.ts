import { useEffect, useState } from 'react';
import { useWorkforceData, workforceResource } from '../workforce/api';
import { localTimestampForApi } from '../../../lib/dates';
import { addDays } from '../workforce/shared';

export type EntryDraft = { employee: string; start: string; end: string; vehicle: string; km: string };
export type TimeEntry = Omit<EntryDraft, 'km'> & { id: string; km: number | null; hours?: number; employeeName?: string; plate?: string };
export type RunningShift = Pick<EntryDraft, 'employee' | 'vehicle'> & { id?: string; start: number };

export const localTime = (date: Date) => localTimestampForApi(date).slice(0, 16).replace(' ', 'T');
export const minutesOf = (entry: Pick<TimeEntry, 'start' | 'end' | 'hours'>) => entry.hours !== undefined
  ? Math.round(entry.hours * 60)
  : (new Date(entry.end).getTime() - new Date(entry.start).getTime()) / 60000;

type Row = { id: number; user_id: number; work_date: string; started_at: string | null; ended_at: string | null;
  vehicle_id: number | null; km: number | null; break_minutes: number; hours: string | number; status: string;
  employee?: { name: string }; vehicle?: { registration_number: string } };
const resource = workforceResource<Row>('time-entries');

async function load(companyId: number) {
  const rows = await resource.list(companyId);
  const open = rows.find(row => row.status === 'running' && row.started_at);
  const running = open ? { id: String(open.id), employee: String(open.user_id), vehicle: String(open.vehicle_id ?? ''),
    start: new Date(`${open.work_date.slice(0, 10)}T${open.started_at}`).getTime() } : null;
  const entries = rows.filter(row => row.status !== 'running').map(row => {
    const day = row.work_date.slice(0, 10);
    const hours = Number(row.hours);
    const nextDay = row.started_at && row.ended_at && row.ended_at < row.started_at;
    return { id: String(row.id), employee: String(row.user_id), vehicle: String(row.vehicle_id ?? ''),
      km: row.km, hours, breakMinutes: row.break_minutes,
      start: row.started_at ? `${day}T${row.started_at}` : '',
      end: row.ended_at ? `${nextDay ? addDays(day, 1) : day}T${row.ended_at}` : '',
      employeeName: row.employee?.name, plate: row.vehicle?.registration_number };
  });
  return { entries, running };
}

export function useTimeTracking(companyId: number, preview: boolean) {
  const remote = useWorkforceData(preview ? 0 : companyId, load);
  const [sampleEntries, setEntries] = useState<TimeEntry[]>([]);
  const [sampleRunning, setRunning] = useState<RunningShift | null>(null);
  const entries = preview ? sampleEntries : remote.data?.entries ?? [];
  const running = preview ? sampleRunning : remote.data?.running ?? null;
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  async function start(employee: string, vehicle: string) {
    if (running || !employee) return false;
    if (!preview) {
      const now = localTime(new Date());
      return remote.write(company => resource.create(company, {
        user_id: Number(employee), vehicle_id: Number(vehicle) || null,
        work_date: now.slice(0, 10), started_at: now.slice(11), status: 'running',
      }));
    }
    const timestamp = Date.now();
    setNow(timestamp);
    setRunning({ employee, vehicle, start: timestamp });
    return true;
  }

  async function save(id: string, draft: EntryDraft, stopRunning = false) {
    const start = preview ? draft.start : draft.start.slice(0, 16);
    const end = preview ? draft.end : draft.end.slice(0, 16);
    const minutes = minutesOf({ start, end });
    const km = draft.km === '' ? null : Number(draft.km);
    if (!draft.employee || !Number.isFinite(minutes) || minutes <= 0 || (!preview && (minutes >= 1440 || (start.slice(0, 10) !== end.slice(0, 10) && start.slice(11) <= end.slice(11))))) return 'time';
    if (km !== null && (!draft.vehicle || !Number.isFinite(km) || km < 0 || (!preview && !Number.isInteger(km)))) return 'km';
    const overlaps = entries.some(entry => entry.id !== id && entry.employee === draft.employee
      && new Date(entry.start) < new Date(draft.end) && new Date(entry.end) > new Date(draft.start));
    if (overlaps) return 'overlap';
    if (!preview) {
      const previous = remote.data?.entries.find(row => row.id === id);
      const fields = { user_id: Number(draft.employee), vehicle_id: Number(draft.vehicle) || null,
        work_date: start.slice(0, 10), started_at: start.slice(11), ended_at: end.slice(11),
        hours: Math.round(Math.max(0, minutes - (previous?.breakMinutes ?? 0)) / 60 * 100) / 100, km };
      const target = stopRunning ? running?.id : id;
      const ok = await remote.write(company => target
        ? resource.update(target, stopRunning ? { ...fields, status: 'draft' } : fields)
        : resource.create(company, fields));
      return ok ? null : 'api';
    }
    const row: TimeEntry = { ...draft, km, id: id || crypto.randomUUID() };
    setEntries(current => id ? current.map(entry => entry.id === id ? row : entry) : [row, ...current]);
    if (stopRunning) setRunning(null);
    return null;
  }

  async function discard() {
    if (preview) { setRunning(null); return true; }
    const id = running?.id;
    return id ? remote.write(() => resource.remove(id)) : false;
  }

  return { ...remote, entries, running, now, start, save, discard };
}


