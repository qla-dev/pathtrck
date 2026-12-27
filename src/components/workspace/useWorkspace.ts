import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api, type ApiUser, type BusinessWorkspace } from '../../services/api';
import type { Language } from '../../types';
import { accountingText } from '../views/accountingCopy';
import { accountWorkspaces, resolveWorkspace, workspaceCompanyId, workspaceKey } from './workspace';

function savedId(userId: number) {
  try { return Number(localStorage.getItem(workspaceKey(userId))); }
  catch { return 0; }
}

export function useWorkspaceSession(user: ApiUser | null, lang: Language) {
  const userId = user?.id;
  const role = user?.role?.name;
  const [items, setItems] = useState<BusinessWorkspace[]>([]);
  const [selected, setSelected] = useState(0);
  const [switching, setSwitching] = useState<BusinessWorkspace>();
  const [failed, setFailed] = useState(false);
  const [hrPreferences, setHrPreferences] = useState<Record<string, boolean>>({});
  const request = useRef(0);

  const load = useCallback(async (preferred: number, target?: BusinessWorkspace) => {
    if (!userId) return;
    const version = ++request.current;
    setFailed(false);
    setSwitching(target);
    try {
      const [response] = await Promise.all([
        api.accounting.workspaces(),
        target && new Promise(resolve => window.setTimeout(resolve, 750)),
      ]);
      if (version !== request.current) return;
      const available = accountWorkspaces(response.data, role);
      const active = resolveWorkspace(available, preferred);
      if (!active) throw new Error('No accessible workspace');
      setItems(available);
      setSelected(active.id);
      try { localStorage.setItem(workspaceKey(userId), String(active.id)); }
      catch { /* The in-memory choice still works when storage is disabled. */ }
      if (target && active.id !== target.id) setFailed(true);
    } catch {
      if (version === request.current) setFailed(true);
    } finally {
      if (version === request.current) setSwitching(undefined);
    }
  }, [userId, role]);

  useEffect(() => {
    if (userId) void load(savedId(userId));
    return () => { ++request.current; };
  }, [load, userId]);

  const active = items.find(item => item.id === selected);
  const companyId = workspaceCompanyId(active);
  const hrPreferenceKey = `freightbook.hr.disabled.${userId}.${companyId}`;
  const hrEnabled = hrPreferences[hrPreferenceKey] ?? (() => {
    try { return localStorage.getItem(hrPreferenceKey) !== '1'; }
    catch { return true; }
  })();
  const setHrEnabled = (enabled: boolean) => {
    setHrPreferences(current => ({ ...current, [hrPreferenceKey]: enabled }));
    try {
      if (enabled) localStorage.removeItem(hrPreferenceKey);
      else localStorage.setItem(hrPreferenceKey, '1');
    } catch { /* The in-memory preference still applies. */ }
  };
  const name = (item: BusinessWorkspace) => item.personal ? accountingText(lang, 'personalWorkspace') : item.name;
  return {
    items, active, switching, failed, lang, user, name,
    displayName: active ? name(active) : user?.name || user?.username || '—',
    workspaceId: selected,
    companyId, hrEnabled, setHrEnabled,
    refresh: () => load(selected || (userId ? savedId(userId) : 0)),
    join: async (token: string) => {
      const { data } = await api.companyInvitations.accept(token);
      await load(data?.company_id || selected);
    },
    select: (target: BusinessWorkspace) => {
      if (!switching && selected !== target.id) void load(target.id, target);
    },
  };
}

export const WorkspaceContext = createContext<ReturnType<typeof useWorkspaceSession> | null>(null);

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext);
  if (!workspace) throw new Error('Missing workspace provider');
  return workspace;
}
