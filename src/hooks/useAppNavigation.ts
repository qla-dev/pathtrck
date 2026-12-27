import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { ApiUser } from '../services/api';
import type { Role } from '../types';
import { canViewCompanyFinance } from '../lib/roles';
import { trackingOptions } from '../lib/fleetTracking';
import {
  canVisit, conversationPath, defaultView, pathFor, profilePaths, readRoute, trackingPath,
  type ProfilePage,
} from '../lib/appRoutes';

export function useAppNavigation(role: Role, user: ApiUser | null, hrEnabled = true) {
  const location = useLocation();
  const navigate = useNavigate();
  const route = readRoute(location.pathname, location.search);
  const isElevatedAdmin = role === 'master' || role === 'superadmin';
  const tracking = trackingOptions(user, isElevatedAdmin);
  const tours = tracking.mode === 'both' ? route.tours : tracking.mode === 'tours';
  const canManageTeam = user
    ? Boolean(user.companies?.length && (isElevatedAdmin || user.can_manage_company_team))
    : isElevatedAdmin || role === 'company' || role === 'manager';
  const access = {
    hasWarehouse: Boolean(user?.have_warehouse),
    hasFleet: Boolean(user?.have_fleet),
    fleetGrant: Boolean(user?.can_access_fleet),
    warehouseCompany: Boolean(user?.companies?.some(company => company.warehouse_first)),
    canManageTeam,
    hrEnabled,
  };
  const allowed = (id: string) => canVisit(role, id, access);
  const valid = route.view && allowed(route.view);
  const view = route.view && valid ? route.view : defaultView(role, access);
  const isLanding = route.path === '/' && !route.view && (!role || location.hash === '#lena-ai');
  const redirect = role && !isLanding && (!valid || route.path === '/')
    ? pathFor(view) + (route.path === '/' ? location.search : '')
    : user && view === 'tracking' && route.tours !== tours
      ? trackingPath(route.layout === 'map' ? 'map' : 'table', tours) + location.search + location.hash
      : null;

  const currentUrl = location.pathname + location.search + location.hash;
  const go = useCallback((path: string, replace = false, state?: unknown) => {
    if (path !== currentUrl || state) void navigate(path, { replace, state });
  }, [currentUrl, navigate]);
  const setView = useCallback((id: string) => go(pathFor(id)), [go]);
  const openConversation = useCallback((id?: string | null) => go(conversationPath(id)), [go]);

  // Closing a click-opened detail returns to its exact parent entry. A pasted link has no
  // in-app parent, so close it in place without sending the user to an unrelated website.
  const detail = (name: 'load' | 'shipment', id: string | null) => {
    const query = new URLSearchParams(location.search);
    if (id) {
      query.set(name, id);
      go(location.pathname + '?' + query, false, { ...location.state, openedDetail: name });
      return;
    }
    // Some modal actions immediately open CRM, support or a shipment. Let that navigation
    // win instead of also going back one step from the new page.
    queueMicrotask(() => {
      if (window.location.pathname + window.location.search + window.location.hash !== currentUrl) return;
      if (location.state?.openedDetail === name) void navigate(-1);
      else {
        query.delete(name);
        go(location.pathname + (query.size ? '?' + query : ''), true, location.state);
      }
    });
  };
  const auth = (path: '/login' | '/register') => go(path, Boolean(route.auth), { fromLanding: isLanding || location.state?.fromLanding });
  const closeAuth = () => {
    if (location.state?.fromLanding) void navigate(-1);
    else go('/', true);
  };
  const isTrackingMapActive = view === 'tracking' && route.layout === 'map';
  return {
    route, view, redirect, isLanding, isTrackingMapActive, isElevatedAdmin, canManageTeam,
    canViewFinance: canViewCompanyFinance(role), allowed, setView, go, auth, closeAuth,
    openConversation, detail,
    isNavItemActive: (id: string) => isTrackingMapActive ? id === 'map' : id === view,
    profile: {
      page: route.profileTab,
      open: (page: ProfilePage) => go(profilePaths[page]),
    },
    tracking: {
      ...tracking,
      layout: route.layout,
      tours,
      setLayout: (mode: typeof route.layout) => go(trackingPath(mode, tours)),
      setTours: (next: boolean) => go(trackingPath(route.layout, tracking.mode === 'both' ? next : tours)),
      loadId: route.loadId,
      setLoadId: (id: string | null) => detail('load', id),
    },
    fleetTarget: location.state?.fleetTarget,
    crmTarget: location.state?.crmTarget,
  };
}
