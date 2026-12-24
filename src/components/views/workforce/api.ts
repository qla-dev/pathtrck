import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { resourceApi, type ListParams } from '../../../services/api';
import { WorkspaceContext } from '../../workspace/useWorkspace';

type WorkforceRow = { id: number };
export type WorkforceScope = { companyId?: number; preview?: boolean };

export function useWorkforceCompany(override?: number) {
  const workspace = useContext(WorkspaceContext);
  return override ?? workspace?.companyId ?? 0;
}

export function workforceResource<T extends WorkforceRow>(path: string) {
  const resource = resourceApi<T>(path);
  return {
    async list(companyId: number, filters: ListParams = {}) {
      const rows: T[] = [];
      for (let page = 1; ; page++) {
        const { data, meta } = await resource.list({ ...filters, company_id: companyId, page, per_page: 100 });
        rows.push(...data);
        if (page >= Number((meta as { last_page?: number } | undefined)?.last_page ?? 1) || !data.length) return rows;
      }
    },
    create: (companyId: number, data: Record<string, unknown>) => resource.create({ ...data, company_id: companyId }),
    update: resource.update,
    remove: resource.remove,
    action: (id: string | number, action: string, data: Record<string, unknown> = {}) =>
      resourceApi<T>(`${path}/${encodeURIComponent(id)}/${action}`).create(data),
  };
}

export function useWorkforceData<T>(companyId: number, load: (id: number) => Promise<T>) {
  const [state, setState] = useState<{ companyId: number; data?: T; error: boolean; loading: boolean }>({
    companyId, error: false, loading: Boolean(companyId),
  });
  const [pendingCompany, setPendingCompany] = useState(0);
  const pending = useRef(new Set<number>());
  const version = useRef(0);
  const mounted = useRef(false);
  const scope = useRef(companyId);
  scope.current = companyId;

  const refresh = useCallback(async () => {
    if (!mounted.current || !companyId || scope.current !== companyId) return;
    const ticket = ++version.current;
    setState(current => ({ ...current, companyId, data: current.companyId === companyId ? current.data : undefined, error: false, loading: true }));
    try {
      const data = await load(companyId);
      if (ticket === version.current && scope.current === companyId) setState({ companyId, data, error: false, loading: false });
    } catch {
      if (ticket === version.current && scope.current === companyId) setState({ companyId, error: true, loading: false });
    }
  }, [companyId, load]);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    return () => { mounted.current = false; version.current++; };
  }, [refresh]);

  async function write(action: (id: number) => Promise<unknown>) {
    if (!companyId || pending.current.has(companyId)) return false;
    pending.current.add(companyId);
    setPendingCompany(companyId);
    try {
      await action(companyId);
      await refresh();
      return true;
    } catch {
      return false;
    } finally {
      pending.current.delete(companyId);
      if (mounted.current) setPendingCompany(current => current === companyId ? 0 : current);
    }
  }

  const current = state.companyId === companyId;
  return {
    data: current ? state.data : undefined,
    loading: Boolean(companyId) && (!current || state.loading),
    error: current && state.error,
    busy: companyId !== 0 && pendingCompany === companyId,
    refresh,
    write,
  };
}
