import { useState } from 'react';
import { useWorkforceData, workforceResource } from '../workforce/api';
import { dayKey } from '../workforce/shared';

export type ExitStatus = 'active' | 'completed' | 'cancelled';
export type ExitDraft = { employee: string; reason: string; type: string; lastDay: string; noticeDate: string; note: string };
export type ExitNote = { id: string; at: string; text: string };
export type ExitCase = Omit<ExitDraft, 'note'> & {
  id: string; status: ExitStatus; stage: number; checked: string[]; notes: ExitNote[]; completedOn?: string; employeeName?: string; checklist?: ChecklistItem[];
};

export const initialExit = (): ExitDraft =>
  ({ employee: '', reason: 'resignation', type: 'voluntary', lastDay: '', noticeDate: dayKey(), note: '' });

type ChecklistItem = { task?: string; done?: boolean; kind?: string; id?: string; at?: string; text?: string };
type Row = {
  id: number; user_id: number; departure_type?: string; reason?: string; notice_date?: string;
  last_day?: string; stage: number; status: 'in_progress' | 'completed' | 'cancelled';
  checklist?: (ChecklistItem | string)[]; updated_at?: string; employee?: { name: string };
};
const casesResource = workforceResource<Row>('offboarding-cases');

async function load(companyId: number): Promise<ExitCase[]> {
  const rows = await casesResource.list(companyId);
  return rows.map(row => {
    const checklist: ChecklistItem[] = Array.isArray(row.checklist) ? row.checklist.flatMap(item =>
      typeof item === 'string' ? [{ task: item, done: true }] : item && typeof item === 'object' ? [item] : []) : [];
    return {
    id: String(row.id),
    employee: String(row.user_id),
    employeeName: row.employee?.name,
    reason: row.reason || 'resignation',
    type: row.departure_type || 'voluntary',
    lastDay: row.last_day?.slice(0, 10) || '',
    noticeDate: row.notice_date?.slice(0, 10) || dayKey(),
    status: row.status === 'in_progress' ? 'active' : row.status,
    stage: Math.max(0, Math.min(4, Number(row.stage) - 1)),
      checklist, checked: checklist.flatMap(item => item.task && item.done ? [item.task] : []),
      notes: checklist.flatMap(item => item.kind === 'note' && item.id && item.at && item.text
        ? [{ id: item.id, at: item.at, text: item.text }] : []),
      completedOn: row.status === 'completed' ? row.updated_at?.slice(0, 10) : undefined,
    };
  });
}

export function useOffboarding(stageCount: number, companyId = 0, preview = true) {
  const remote = useWorkforceData(preview ? 0 : companyId, load);
  const [cases, setCases] = useState<ExitCase[]>([]);
  const [selected, setSelected] = useState('');
  const activeCases = preview ? cases : remote.data ?? [];
  const activeCase = activeCases.find(row => row.id === selected);

  async function create(draft: ExitDraft) {
    if (!draft.employee || !draft.lastDay || !draft.reason || (draft.noticeDate && draft.noticeDate > draft.lastDay)) return 'invalid';
    if (activeCases.some(row => row.employee === draft.employee && row.status === 'active')) return 'duplicate';
    if (!preview) {
      let id = '';
      const ok = await remote.write(async company => {
        const { data } = await casesResource.create(company, {
          user_id: Number(draft.employee),
          departure_type: draft.type,
          reason: draft.reason,
          notice_date: draft.noticeDate || null,
          last_day: draft.lastDay,
          checklist: draft.note.trim()
            ? [{ kind: 'note', id: crypto.randomUUID(), at: new Date().toISOString(), text: draft.note.trim() }] : [],
        });
        id = String(data.id);
      });
      if (ok) setSelected(id);
      return ok ? null : 'api';
    }
    const { note, ...fields } = draft;
    const id = crypto.randomUUID();
    const row: ExitCase = { ...fields, id, status: 'active', stage: 0, checked: [], notes: [] };
    if (note.trim()) row.notes = [{ id: crypto.randomUUID(), at: new Date().toISOString(), text: note.trim() }];
    setCases(current => [row, ...current]);
    setSelected(id);
    return null;
  }

  function updateActive(id: string, update: (row: ExitCase) => ExitCase) {
    if (!preview) return;
    setCases(current => current.map(row => row.id === id && row.status === 'active' ? update(row) : row));
  }

  async function toggle(id: string, key: string) {
    if (!preview) {
      const row = activeCases.find(item => item.id === id && item.status === 'active');
      if (!row) return false;
      const checklist = [...(row.checklist ?? []).filter(item => item.task !== key),
        { task: key, done: !row.checked.includes(key) }];
      return remote.write(() => casesResource.update(id, { checklist }));
    }
    updateActive(id, row => ({
      ...row, checked: row.checked.includes(key) ? row.checked.filter(item => item !== key) : [...row.checked, key],
    }));
    return true;
  }

  async function addNote(id: string, text: string) {
    if (!text.trim()) return false;
    const note = { id: crypto.randomUUID(), at: new Date().toISOString(), text: text.trim() };
    if (!preview) {
      const row = activeCases.find(item => item.id === id && item.status === 'active');
      if (!row) return false;
      return remote.write(() => casesResource.update(id, { checklist: [{ kind: 'note', ...note }, ...(row.checklist ?? [])] }));
    }
    updateActive(id, row => ({ ...row, notes: [note, ...row.notes] }));
    return true;
  }

  async function advance(id: string, checklist: readonly string[]) {
    if (!preview) {
      const row = activeCases.find(item => item.id === id && item.status === 'active');
      if (!row) return false;
      if (row.stage >= stageCount - 1) {
        if (!checklist.every(key => row.checked.includes(key))) return false;
        return remote.write(() => casesResource.action(id, 'complete'));
      }
      return remote.write(() => casesResource.action(id, 'advance'));
    }
    updateActive(id, row => {
      if (row.stage < stageCount - 1) return { ...row, stage: row.stage + 1 };
      return checklist.every(key => row.checked.includes(key)) ? { ...row, status: 'completed', completedOn: dayKey() } : row;
    });
    return true;
  }

  async function cancel(id: string) {
    if (!preview) return remote.write(() => casesResource.action(id, 'cancel'));
    updateActive(id, row => ({ ...row, status: 'cancelled' }));
    return true;
  }
  return { ...remote, cases: activeCases, activeCase, setSelected, create, toggle, addNote, advance, cancel };
}
