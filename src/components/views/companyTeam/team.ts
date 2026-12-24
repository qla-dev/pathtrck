import { Banknote, Crown, FileCheck2, Radio, Truck, UserRound, Users, Warehouse } from 'lucide-react';
import type { CompanyTeamLicences } from '../../../services/api';
import type { UserSubscription } from '../../../types';
import type { StatusTone } from '../../ui/StatusBadge';
import type { teamText } from './copy';

export const roleIcons = {
  company: Crown, manager: Users, dispatcher: Radio, customs_officer: FileCheck2,
  finance: Banknote, warehouse: Warehouse, driver: Truck, user: UserRound,
};
export type TeamRole = keyof typeof roleIcons;
export const teamRoles = Object.keys(roleIcons) as TeamRole[];
export const statusTone = { active: 'ok', invited: 'warn', inactive: 'muted', expired: 'bad' } satisfies Record<string, StatusTone>;
export type Member = {
  id: string;
  databaseId: number;
  userId?: number;
  name: string;
  email: string;
  username?: string;
  phone?: string;
  countryCode?: string;
  joinedAt?: string;
  role: TeamRole;
  canManage: boolean;
  status: keyof typeof statusTone;
  token?: string;
};

type Row = Record<string, unknown>;

function teamRole(value: unknown): TeamRole {
  return teamRoles.find(role => role !== 'company' && role === value) ?? 'user';
}

export function teamMembers(companyId: number, ownerId: number, memberships: Row[], invitations: Row[], now: number): Member[] {
  const current = (row: Row) => Number(row.company_id) === companyId;
  const members = memberships.filter(current).map((row): Member => {
    const user = (row.user ?? {}) as Row;
    const userId = Number(row.user_id ?? user.id) || undefined;
    const owner = userId === ownerId;
    return {
      id: 'm-' + row.id, databaseId: Number(row.id), userId,
      name: String(user.name || '—'), email: String(user.email || ''),
      username: String(user.username || '').trim(),
      phone: String(user.phone || '').trim(),
      countryCode: String(user.country_code || '').trim().toUpperCase(),
      joinedAt: String(row.joined_at || ''),
      role: owner ? 'company' : teamRole(row.membership_role),
      canManage: !owner && Boolean(row.can_manage) && row.status === 'active',
      status: row.status === 'active' ? 'active' : 'inactive',
    };
  });
  const invites = invitations.filter(row => current(row) && row.status === 'pending').map((row): Member => {
    const email = String(row.email || '');
    const valid = Date.parse(String(row.expires_at)) > now;
    return {
      id: 'i-' + row.id, databaseId: Number(row.id),
      name: email.split('@')[0], email, role: teamRole((row.role as Row)?.name),
      canManage: false, status: valid ? 'invited' : 'expired',
      token: valid && row.token ? String(row.token) : undefined,
    };
  });
  return [...members.sort((a,b) => Number(b.role === 'company') - Number(a.role === 'company')), ...invites];
}

export function licenceCount(seats: CompanyTeamLicences | null, t: ReturnType<typeof teamText>) {
  if (seats?.unlimited) return t('unlimited');
  if (seats?.available == null || seats.total == null) return '—';
  if (seats.inactive) return '0';
  return `${seats.available} / ${seats.total}`;
}

// Older API versions expose the owner's subscription and membership list separately.
export type OwnerPlan = { subscription: UserSubscription | null; unlimited: boolean; plan?: string };

export function licencesFromOwner(companyId: number, ownerId: number, owner: OwnerPlan, rows: Row[], now: number): CompanyTeamLicences {
  const seats = new Set([ownerId]);
  let plan = owner.plan;
  for (const row of rows) {
    if (Number(row.company_id) !== companyId) continue;
    plan ??= (row.company as { plan?: string })?.plan;
    const id = Number(row.user_id ?? (row.user as Row)?.id);
    if (row.status === 'active' && id) seats.add(id);
  }
  const { subscription, unlimited } = owner;
  const pkg = subscription?.subscription_package;
  const inactive = !unlimited && !!subscription && (!subscription.active
    || (!!subscription.expires_at && Date.parse(subscription.expires_at) <= now));
  const feature = pkg?.features?.find(item => /^licences_\d+$/.test(item.key));
  const slug = (pkg?.slug ?? plan ?? '').toLowerCase();
  const legacy: Record<string, number> = { starter: 1, pro: 2, business: 4 };
  const capacity = feature ? Number(feature.key.slice('licences_'.length)) : legacy[slug] ?? null;
  const total = unlimited ? null : inactive ? 0 : capacity;
  return {
    company_id: companyId, plan: pkg?.name ?? plan ?? '', unlimited, inactive, used: seats.size, total,
    available: total === null ? null : Math.max(0, total - seats.size),
  };
}
