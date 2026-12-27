import { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { Context } from '../components/views/accounting/shared';

const preferenceChanged = 'freightbook:accounting-preference-changed';
const settingsSaved = 'freightbook:accounting-settings-saved';

export function useAccountingHidden(userId: number | undefined, workspaceId: number) {
  const key = `profile.accounting.hidden.${userId}.${workspaceId}`;
  const read = () => {
    try { return localStorage.getItem(key) === '1'; }
    catch { return false; }
  };
  const [preference, setPreference] = useState(() => ({ key, hidden: read() }));
  const hidden = preference.key === key ? preference.hidden : read();

  useEffect(() => {
    const update = (event: Event) => {
      const next = (event as CustomEvent<typeof preference>).detail;
      if (next.key === key) setPreference(next);
    };
    window.addEventListener(preferenceChanged, update);
    return () => window.removeEventListener(preferenceChanged, update);
  }, [key]);

  const setHidden = (hidden: boolean) => {
    try {
      if (hidden) localStorage.setItem(key, '1');
      else localStorage.removeItem(key);
    } catch { /* The preference still applies for this session. */ }
    const next = { key, hidden };
    setPreference(next);
    window.dispatchEvent(new CustomEvent(preferenceChanged, { detail: next }));
  };

  return [hidden, setHidden] as const;
}

export function notifyAccountingSettingsSaved(workspaceId: number) {
  window.dispatchEvent(new CustomEvent(settingsSaved, { detail: workspaceId }));
}

export function useAccountingNavigation(userId: number | undefined, workspaceId: number) {
  const [hidden] = useAccountingHidden(userId, workspaceId);
  const [settings, setSettings] = useState<{
    workspaceId: number;
    context: Pick<Context, 'configured' | 'personal' | 'pos_enabled'>;
  }>();

  useEffect(() => {
    if (!userId || !workspaceId) return;
    let version = 0;
    const load = async () => {
      const request = ++version;
      try {
        const { data } = await api.accounting.get<Context>(workspaceId, 'context');
        if (request === version) setSettings({ workspaceId, context: data });
      } catch { /* Keep the last known settings if a refresh fails. */ }
    };
    const refresh = (event: Event) => {
      if ((event as CustomEvent<number>).detail === workspaceId) void load();
    };
    window.addEventListener(settingsSaved, refresh);
    void load();
    return () => {
      ++version;
      window.removeEventListener(settingsSaved, refresh);
    };
  }, [userId, workspaceId]);

  const context = settings?.workspaceId === workspaceId ? settings.context : undefined;
  // Personal workspaces use these screens to set up their own books and sales.
  const available = Boolean(context?.configured || context?.personal);
  return { accounting: available && !hidden, smartPos: available && context?.pos_enabled !== false };
}
