import { useContext } from 'react';
import { WorkspaceContext } from '../../workspace/useWorkspace';
import { useWorkforceData, workforceResource } from './api';
import type { Employee, Vehicle } from './shared';

const memberships = workforceResource<{ id: number; company_id: number; user_id: number; status: string; user?: { name: string } }>('company-memberships');
const fleet = workforceResource<{ id: number; company_id: number | null; registration_number?: string }>('vehicles');

async function employeesFor(company: number): Promise<Employee[]> {
  const rows = await memberships.list(company);
  const employees = new Map<string, Employee>();
  for (const row of rows) {
    if (Number(row.company_id) !== company || row.status !== 'active' || !row.user?.name) continue;
    employees.set(String(row.user_id), { id: row.user_id, name: row.user.name });
  }
  return [...employees.values()];
}

async function vehiclesFor(company: number): Promise<Vehicle[]> {
  const rows = await fleet.list(company);
  return rows.flatMap(row => Number(row.company_id) === company && row.registration_number
    ? [{ id: row.id, plate: row.registration_number }] : []);
}

export function useWorkforceEmployees(company: number, supplied?: readonly Employee[]) {
  const workspace = useContext(WorkspaceContext);
  const { data } = useWorkforceData(supplied ? 0 : company, employeesFor);
  if (supplied) return supplied;
  const user = workspace?.user;
  const ownerId = workspace?.active?.owner_user_id;
  if (company === workspace?.companyId && user && user.id === ownerId && !data?.some(member => Number(member.id) === user.id)) {
    return [{ id: user.id, name: user.name }, ...(data ?? [])];
  }
  return data ?? [];
}

export function useWorkforceVehicles(company: number, supplied?: readonly Vehicle[]) {
  const { data } = useWorkforceData(supplied ? 0 : company, vehiclesFor);
  return supplied ?? data ?? [];
}
