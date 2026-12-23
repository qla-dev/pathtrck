import {useFormRecovery,restoreFormValue} from '../../hooks/useFormRecovery';
import { useEffect, useState } from 'react';
import { ClipboardList } from 'lucide-react';

import type { Language } from '../../types';
import { api } from '../../services/api';
import { ProfileToggle } from './profile/ProfileForm';
import { IntegrationActions } from './profile/IntegrationActions';
import { Card } from '../ui/Card';
import { InlineDataState } from '../ui/InlineDataState';
import { Notice } from '../ui/Notice';
import { StatusBadge } from '../ui/StatusBadge';
import { Label, TextField } from '../modals/AddWarehouseModal/fields';
import { type Row, useAccounting } from './accounting/shared';
import { CatalogSyncSettings } from './CatalogSyncSettings';
import { CrmPushSettings } from './CrmPushSettings';
import { PantheonPanel } from './PantheonPanel';

/*
 * Company details -> Integracije. SmartFreight works on its own; PANTHEON is only a connector.
 * Agent note: every module keeps its data locally and a sync pushes/pulls PANTHEON (accounting
 * postings, CRM pull, work orders). Never add a UI action that writes PANTHEON directly.
 */
export function CompanyIntegrations({ lang }: { lang: Language }) {
  const acc = useAccounting(lang);
  const { t, company, loading, can, error } = acc;
  if (!company) return <Notice static tone="warn">{t('noCompany')}</Notice>;
  if (loading) return <Card className="shadow-none" contentClassName="p-0"><InlineDataState loading empty="" /></Card>;
  if (!can('integrations')) return <Notice static tone="warn">{error || t('integrations_no_access')}</Notice>;
  return <div key={company} className="min-w-0 space-y-3">
    {error && <Notice static tone="bad">{error}</Notice>}
    <PantheonPanel acc={acc} canSync={can('setup')} canWrite={can('post')} />
    <CatalogSyncSettings company={company} t={t} fail={acc.fail} />
    <CrmPushSettings company={company} t={t} fail={acc.fail} />
    <OpsPantheonSettings company={company} t={t} fail={acc.fail} />
  </div>;
}

/** Work orders (FreightBook Ops) -> PANTHEON tHF_WOEx. Dry run first; writing needs the connector write switch too. */
function OpsPantheonSettings({ company, t, fail }: { company: number; t: (k: string) => string; fail: (e: unknown) => void }) {
  const [form, setForm] = useState<Row>({ sync_enabled: false, order_doc_type: '', push_orders_from: '', default_worker: '', worker_map: {} as Record<string, string> });
  const [state, setState] = useState<Row | null>(null); const [result, setResult] = useState<Row | null>(null); const [busy, setBusy] = useState(false);
  useEffect(() => { api.accounting.get<Row | null>(company, 'integrations/ops-pantheon').then(r => { const s = r.data; setState(s); if (s) setForm({ sync_enabled: !!s.sync_enabled, order_doc_type: s.order_doc_type ?? '', push_orders_from: s.push_orders_from ?? '', default_worker: s.default_worker ?? '', worker_map: s.worker_map ?? {} }); }).catch(() => undefined); }, [company]);
  const run = async (fn: () => Promise<void>) => { if (busy) return; setBusy(true); try { await fn(); } catch (e) { fail(e); } finally { setBusy(false); } };
  useFormRecovery({module:'settings',formKey:'ops-connector',companyId:company,submitPaths:[`^/accounting/${company}/integrations/ops-pantheon$`]},{form},recovered=>{setForm((previous:any)=>restoreFormValue(previous,recovered.form));},{active:true});
  const summary = (result ?? state?.last_sync_summary) as Row | null;
  return <Card className="shadow-none" contentClassName="p-0"
    icon={ClipboardList} subtitle={t('ops_sync_note')} title={<h3 className="font-black">{t('ops_sync_title')}</h3>}
    headerAction={state?.last_sync_status && (
      <StatusBadge tone={state.last_sync_status === 'ok' ? 'ok' : 'bad'}>
        {state.last_sync_status === 'ok' ? t('pantheon_connected') : t('failed')} · {String(state.last_synced_at ?? '').slice(0, 16)}
      </StatusBadge>
    )}>
    <div className="space-y-4 p-4 sm:p-5">
      <ProfileToggle icon={ClipboardList} title={t('ops_sync_enabled')} checked={!!form.sync_enabled} disabled={busy}
        onChange={value => setForm({ ...form, sync_enabled: value })} />
      <div className="grid items-end gap-4 sm:grid-cols-2">
        <label className="block min-w-0"><Label>{t('ops_order_doc_type')}</Label><TextField value={form.order_doc_type} maxLength={4} placeholder="6A00" onChange={e => setForm({ ...form, order_doc_type: e.target.value.toUpperCase() })} /></label>
        <label className="block min-w-0"><Label>{t('ops_push_from')}</Label><TextField type="date" value={form.push_orders_from} onChange={e => setForm({ ...form, push_orders_from: e.target.value })} /></label>
      </div>
      <div className="space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
        <div><p className="text-sm font-semibold">{t('ops_workers')}</p><p className="mt-1 text-xs text-slate-500">{t('ops_workers_note')}</p></div>
        <div className="grid items-end gap-4 sm:grid-cols-2">
          <label className="block min-w-0"><Label>{t('ops_default_worker')}</Label><TextField value={form.default_worker} maxLength={30} onChange={e => setForm({ ...form, default_worker: e.target.value })} /></label>
          {(state?.members ?? []).map((m: Row) => <label key={m.id} className="block"><Label>{m.name}</Label><TextField value={(form.worker_map as Record<string, string>)[String(m.id)] ?? ''} maxLength={30}
            onChange={e => setForm({ ...form, worker_map: { ...(form.worker_map as Record<string, string>), [String(m.id)]: e.target.value } })} /></label>)}
        </div>
      </div>
    </div>
    <IntegrationActions t={t} busy={busy} canPreview={!!state} canSync={!!state?.sync_enabled}
      onSave={() => void run(async () => setState((await api.accounting.send<Row>(company, 'integrations/ops-pantheon', { ...form, order_doc_type: form.order_doc_type || null, push_orders_from: form.push_orders_from || null, default_worker: form.default_worker || null,
        worker_map: Object.fromEntries(Object.entries(form.worker_map as Record<string, string>).filter(([, v]) => v)) })).data))}
      onSync={write => void run(async () => setResult((await api.accounting.send<Row>(company, 'integrations/ops-pantheon/sync', { write })).data))} />
    {summary && <div className="space-y-1 border-t border-slate-100 p-4 text-sm sm:px-5 dark:border-slate-800">
      <p>{t('ops_pushed')}: {(summary.pushed ?? []).length} · {t('pantheon_updated')}: {(summary.updated ?? []).length} · {t('ops_pulled_closed')}: {(summary.pulled_closed ?? []).length}</p>
      {(summary.waiting ?? []).slice(0, 20).map((w: Row) => <p key={w.order_id} className="text-xs text-amber-700 dark:text-amber-400">{w.reference}: {(w.problems ?? []).map((p: string) => t(`ops_problem_${p.split(':')[0]}`) + (p.includes(':') ? p.slice(p.indexOf(':')) : '')).join(' · ')}</p>)}
    </div>}
  </Card>;
}
