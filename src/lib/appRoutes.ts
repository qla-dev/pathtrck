import type { Role } from '../types';
import type { ProfileTab } from '../components/views/profile/useProfile';
import type { TrackingLayoutMode } from '../components/views/TrackingView';
import { canOpenView, type AccessContext } from './permissions';
import { canViewCompanyFinance, isCompanyOperationsRole } from './roles';

// Stable, language-independent URLs. Navigation IDs also work as incoming aliases.
export const viewPaths = {
  feed: '/freight-exchange',
  tracking: '/tracking',
  map: '/map',
  messages: '/messages',
  profile: '/profile',
  notes: '/documents',
  fleet: '/fleet',
  'load-planning': '/load-planning',
  company: '/company',
  'company-team': '/team',
  'warehouse-overview': '/warehouse',
  warehouses: '/warehouses',
  docks: '/docks',
  finance: '/finance',
  accounting: '/accounting',
  'smart-pos': '/smart-pos',
  crm: '/crm',
  ops: '/operations',
  automations: '/automations',
  'tariffs-hs': '/tariffs',
  pricing: '/pricing',
  usage: '/usage',
  'payment-history': '/payment-history',
  admin: '/admin',
  'admin-customers': '/admin/customers',
  'admin-companies': '/admin/companies',
  'admin-drivers': '/admin/drivers',
  'admin-warehouse-companies': '/admin/warehouse-companies',
  'ai-stats': '/ai-stats',
  'email-studio': '/email-studio',
  'lena-skills': '/lena-skills',
  'legal-sources': '/legal-sources',
  aircraft: '/aircraft',
  vessels: '/vessels',
  absences: '/absences',
  'time-tracking': '/time-tracking',
  'shift-planner': '/shifts',
  payroll: '/payroll',
  onboarding: '/onboarding',
  offboarding: '/offboarding',
} as const;

export type AppView = keyof typeof viewPaths;
export type ProfilePage = ProfileTab | 'subscription';
export const profilePaths: Record<ProfilePage, string> = {
  general: viewPaths.profile,
  company: '/profile/company',
  settings: '/profile/settings',
  operations: '/profile/operations',
  record: '/profile/record',
  country_verification: '/profile/verification',
  integrations: '/profile/integrations',
  reviews: '/profile/reviews',
  subscription: '/profile/subscription',
};

const byPath = new Map<string, AppView>();
for (const view of Object.keys(viewPaths) as AppView[]) {
  byPath.set(viewPaths[view], view);
  byPath.set('/' + view, view);
}
byPath.set('/frights', 'feed');
byPath.set('/history', 'tracking');

export const pathFor = (id: string) => {
  const view = byPath.get('/' + id);
  return view ? viewPaths[view] : '/';
};
export const conversationPath = (id?: string | null) => id
  ? viewPaths.messages + '/' + encodeURIComponent(id) : viewPaths.messages;

export function trackingPath(layout: TrackingLayoutMode, tours: boolean) {
  const page = layout === 'map' ? viewPaths.map : viewPaths.tracking;
  const query = layout === 'list' || layout === 'grid' ? '?layout=' + layout : '';
  return page + (tours ? '/tours' : '') + query;
}

export function readRoute(pathname: string, search: string) {
  const path = pathname.replace(/\/+$/, '') || '/';
  const query = new URLSearchParams(search);
  const supply = query.has('supply_order') && path === '/';
  const profileTab = path === '/profile/accounting' ? 'settings'
    : (Object.keys(profilePaths) as ProfilePage[]).find(tab => profilePaths[tab] === path);
  const conversationId = /^\/messages\/([\w-]+)$/.exec(path)?.[1];
  const tours = path === '/tracking/tours' || path === '/map/tours';
  const requested = supply ? 'ops' : profileTab ? 'profile' : conversationId ? 'messages'
    : byPath.get(tours ? path.slice(0, -6) : path);
  const mode = query.get('layout');
  const layout: TrackingLayoutMode = requested === 'map' ? 'map'
    : mode === 'list' || mode === 'grid' ? mode : 'table';
  const view = requested === 'map' ? 'tracking' : requested;
  const detailId = (name: string) => {
    const value = query.get(name);
    return value && /^[\w-]+$/.test(value) ? value : null;
  };
  return {
    storage: view === 'feed' && query.get('mode') === 'storage',
    path, view, layout, tours, profileTab: profileTab ?? 'general', conversationId,
    loadId: detailId('load'), shipmentId: detailId('shipment'),
    auth: path === '/login' ? 'login' : path === '/register' ? 'setup' : undefined,
  } as const;
}

export type NavigationAccess = AccessContext & { canManageTeam: boolean; hrEnabled?: boolean };
export function canVisit(role: Role, view: string, access: NavigationAccess) {
  if (!role) return false;
  if (['admin', 'aircraft', 'vessels', 'ai-stats', 'lena-skills', 'legal-sources'].includes(view)) {
    return role === 'superadmin' || role === 'master';
  }
  if (view === 'company-team') return access.canManageTeam;
  if (['absences', 'time-tracking', 'shift-planner', 'payroll', 'onboarding', 'offboarding'].includes(view)) return access.canManageTeam && access.hrEnabled !== false;
  if (view === 'company') return isCompanyOperationsRole(role);
  if (view === 'finance' && !canViewCompanyFinance(role)) return false;
  return canOpenView(role, view === 'map' ? 'tracking' : view, access);
}

export function defaultView(role: Role, access: NavigationAccess): AppView {
  const first = role === 'driver' ? 'feed'
    : isCompanyOperationsRole(role) ? (access.warehouseCompany ? 'warehouse-overview' : 'company')
    : role === 'finance' ? 'finance'
    : role === 'warehouse' ? 'warehouse-overview'
    : role === 'superadmin' || role === 'master' ? 'admin' : 'tracking';
  const choices: AppView[] = [first, 'tracking', 'feed', 'notes', 'finance'];
  return choices.find(id => canVisit(role, id, access)) ?? 'profile';
}
