import { useState } from 'react';
import { useWorkforceData, workforceResource } from '../workforce/api';
import { dayKey } from '../workforce/shared';

export type RunStatus = 'draft' | 'calculated' | 'exported' | 'paid';
export type WageCategory = 'base' | 'overtime' | 'night' | 'allowance' | 'tax' | 'insurance';
export type WageLine = { code: string; category?: WageCategory; cents: number };
export type PayRecord = { id: string; itemId?: number; name: string; wages: WageLine[]; stored?: { gross: number; deductions: number; net: number } };
export type PayrollRun = { id: string; period: string; status: RunStatus; employees: PayRecord[] };

type RunRow = { id: number; period: string; status: RunStatus };
type ItemRow = { id: number; payroll_run_id: number; user_id: number; gross?: number; deductions?: number; net?: number;
  wages?: { code?: string; category?: string; amount?: number; cents?: number }[]; employee?: { name: string } };
const runsResource = workforceResource<RunRow>('payroll-runs');
const itemsResource = workforceResource<ItemRow>('payroll-items');

export const wageDefinitions: { code: string; category: WageCategory }[] = [
  { code: '0100', category: 'base' },
  { code: '0200', category: 'overtime' },
  { code: '0300', category: 'night' },
  { code: '0400', category: 'allowance' },
  { code: '5100', category: 'tax' },
  { code: '5200', category: 'insurance' },
];

export function totals(wages: readonly WageLine[]) {
  const gross = wages.reduce((total, line) => total + Math.max(0, line.cents), 0);
  const deductions = wages.reduce((total, line) => total - Math.min(0, line.cents), 0);
  return { gross, deductions, net: gross - deductions };
}

export function runTotals(run?: PayrollRun) {
  if (!run) return { gross: 0, deductions: 0, net: 0 };
  return run.employees.reduce((sum, person) => {
    const amount = person.stored ?? totals(person.wages);
    return { gross: sum.gross + amount.gross, deductions: sum.deductions + amount.deductions, net: sum.net + amount.net };
  }, { gross: 0, deductions: 0, net: 0 });
}

async function loadRuns(companyId: number): Promise<PayrollRun[]> {
  const [runs, items] = await Promise.all([runsResource.list(companyId), itemsResource.list(companyId)]);
  const rows = runs.map(run => ({
      id: String(run.id),
      period: run.period,
      status: run.status,
      employees: items.filter(item => Number(item.payroll_run_id) === Number(run.id)).map(item => ({
        id: String(item.user_id),
        itemId: item.id,
        name: item.employee?.name || `#${item.user_id}`,
        wages: Array.isArray(item.wages) ? item.wages.flatMap(line => {
          if (!line?.code) return [];
          const cents = line.amount == null ? Number(line.cents) : Math.round(Number(line.amount) * 100);
          if (!Number.isFinite(cents)) return [];
          const category = wageDefinitions.find(def => def.code === line.code || def.category === line.category)?.category;
          return [{ code: line.code, category, cents }];
        }) : [],
        stored: {
          gross: Math.round(Number(item.gross ?? 0) * 100),
          deductions: Math.round(Number(item.deductions ?? 0) * 100),
          net: Math.round(Number(item.net ?? 0) * 100),
        },
      })),
  }));
  return rows.sort((a, b) => b.period.localeCompare(a.period));
}

const sample = [
  { id: 'DEMO-01', name: 'Lea Weber', amounts: [256000, 15400, 12800, 8000, -40100, -48700] },
  { id: 'DEMO-02', name: 'Emir Hadzic', amounts: [248000, 21400, 9600, 6500, -38700, -46800] },
  { id: 'DEMO-03', name: 'Mara Novak', amounts: [275000, 0, 3800, 4500, -44300, -52300] },
];

export function usePayroll(companyId = 0, preview = true) {
  const remote = useWorkforceData(preview ? 0 : companyId, loadRuns);
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const activeRuns = preview ? runs : remote.data ?? [];

  async function calculate(period: string) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period) || period > dayKey().slice(0, 7) || activeRuns.some(run => run.period === period)) return null;
    if (!preview) {
      let id = '';
      const ok = await remote.write(async company => {
        const { data } = await runsResource.create(company, { period, status: 'draft' });
        id = String(data.id);
      });
      return ok ? id : null;
    }
    const employees = sample.map(person => ({
      id: person.id, name: person.name,
      wages: wageDefinitions.map((line, index) => ({ ...line, cents: person.amounts[index] })),
    }));
    const run: PayrollRun = { period, id: crypto.randomUUID(), employees, status: 'calculated' };
    setRuns(current => [run, ...current].sort((a, b) => b.period.localeCompare(a.period)));
    return run.id;
  }

  async function execute(run: PayrollRun) {
    if (run.status !== 'draft' || !run.employees.length) return false;
    if (!preview) return remote.write(() => runsResource.action(run.id, 'execute'));
    setRuns(current => current.map(row => row.id === run.id ? { ...row, status: 'calculated' } : row));
    return true;
  }

  async function saveEmployee(run: PayrollRun, employee: string, wages: WageLine[]) {
    const amount = totals(wages);
    if (run.status !== 'draft' || !Number(employee) || !wages.length || amount.net < 0) return false;
    if (!preview) {
      const existing = run.employees.find(person => person.id === employee)?.itemId;
      const fields = {
        payroll_run_id: Number(run.id), user_id: Number(employee),
        gross: amount.gross / 100, deductions: amount.deductions / 100, net: amount.net / 100,
        wages: wages.map(line => ({ code: line.code, category: line.category, amount: line.cents / 100 })),
      };
      return remote.write(company => existing ? itemsResource.update(existing, fields) : itemsResource.create(company, fields));
    }
    const name = employee;
    setRuns(current => current.map(row => row.id === run.id
      ? { ...row, employees: [...row.employees, { id: employee, name, wages }] } : row));
    return true;
  }

  async function advance(id: string, status: 'exported' | 'paid') {
    const previous = status === 'exported' ? 'calculated' : 'exported';
    if (!activeRuns.some(run => run.id === id && run.status === previous)) return false;
    if (!preview) return remote.write(() => runsResource.update(id, { status }));
    setRuns(current => current.map(run => {
      if (run.id !== id) return run;
      return run.status === previous ? { ...run, status } : run;
    }));
    return true;
  }

  return { ...remote, runs: activeRuns, calculate, execute, saveEmployee, advance };
}
