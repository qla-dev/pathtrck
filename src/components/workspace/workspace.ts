import type { Role } from '../../types';
import type { ApiUser, BusinessWorkspace } from '../../services/api';

export const workspaceKey = (userId: number) => `freightbook.workspace.${userId}`;

// A private workspace remains available for individual accounts and before a firm is connected.
export function accountWorkspaces(items: BusinessWorkspace[], role?: Role) {
  const companies = items.filter(item => !item.personal);
  const business = role && ['company', 'manager', 'finance', 'dispatcher', 'customs_officer', 'warehouse'].includes(role);
  if (companies.length && (business || companies.some(item => item.membership_role === 'finance'))) {
    return companies;
  }
  return items;
}

export function resolveWorkspace(items: BusinessWorkspace[], preferred: number) {
  return items.find(item => item.id === preferred) ?? items[0];
}

// Only the workspace-aware APIs accept a personal workspace ID as a resource path.
export function workspaceCompanyId(active?: BusinessWorkspace) {
  return active?.personal ? undefined : active?.id;
}

export function userInWorkspace(user: ApiUser | null, active?: BusinessWorkspace): ApiUser | null {
  if (!user || !active) return user;
  const company = user.companies?.find(row => Number(row.id) === active.id);
  return {
    ...user,
    companies: active.personal ? [] : [{ ...company, ...active }],
    can_manage_company_team: !active.personal && Boolean(active.can_manage_team),
  };
}
