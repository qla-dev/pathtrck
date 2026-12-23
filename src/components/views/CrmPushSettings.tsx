import {useFormRecovery,restoreFormValue} from '../../hooks/useFormRecovery';
import { useEffect, useState } from 'react';
import { Handshake } from 'lucide-react';

import { api } from '../../services/api';
import { ProfileToggle } from './profile/ProfileForm';
import { IntegrationActions } from './profile/IntegrationActions';
import { Card } from '../ui/Card';
import { Label, TextField } from '../modals/AddWarehouseModal/fields';
import type { Row } from './accounting/shared';

/** SmartFreight CRM offers/orders -> PANTHEON tHE_Order (CrmPantheonPush). Dry run first; writing also needs the connector write switch. */
export function CrmPushSettings({ company, t, fail }: { company: number; t: (k: string) => string; fail: (e: unknown) => void }) {
  const [form, setForm] = useState<Row>({ crm_push_enabled: false, crm_push_doc_type: '', crm_push_from: '' });
  const [result, setResult] = useState<Row | null>(null); const [busy, setBusy] = useState(false); const [ready, setReady] = useState(false);
  const recovery23=useFormRecovery({module:"crm",formKey:"CrmPushSettings",recordKey:'new',companyId:company||undefined,submitPaths:[`^/accounting/${company}/crm/.*settings.*$`]},{form},recovered=>{setForm((previous:any)=>restoreFormValue(previous,recovered.form));},{active:true,scopeReady:!!(company)&&(ready)});

  useEffect(() => {
    api.accounting.get<Row | null>(company, 'crm/pantheon/settings').then(r => { if (r.data) { setReady(true); setForm({ crm_push_enabled: !!r.data.crm_push_enabled, crm_push_doc_type: r.data.crm_push_doc_type ?? '', crm_push_from: r.data.crm_push_from ?? '' }); } }).catch(() => undefined);
  }, [company]);
  const run = async (fn: () => Promise<void>) => { if (busy) return; setBusy(true); try { await fn(); } catch (e) { fail(e); } finally { setBusy(false); } };
  const push = (write: boolean) => run(async () => setResult((await api.accounting.send<Row>(company, 'crm/pantheon/push', { write })).data));
  if (!ready) return null;
  return <Card className="shadow-none" contentClassName="p-0"
    icon={Handshake} subtitle={t('crm_push_note')} title={<h3 className="font-black">{t('crm_push_title')}</h3>}>
    <div className="space-y-4 p-4 sm:p-5">
      <ProfileToggle icon={Handshake} title={t('crm_push_enabled')} checked={!!form.crm_push_enabled} disabled={busy}
        onChange={value => setForm({ ...form, crm_push_enabled: value })} />
      <div className="grid items-end gap-4 sm:grid-cols-2">
        <label className="block min-w-0"><Label>{t('crm_push_doc_type')}</Label><TextField value={form.crm_push_doc_type} maxLength={4} placeholder="0110" onChange={e => setForm({ ...form, crm_push_doc_type: e.target.value.toUpperCase() })} /></label>
        <label className="block min-w-0"><Label>{t('crm_push_from')}</Label><TextField type="date" value={form.crm_push_from} onChange={e => setForm({ ...form, crm_push_from: e.target.value })} /></label>
      </div>
    </div>
    <IntegrationActions t={t} busy={busy} canSync={!!form.crm_push_enabled}
      onSave={() => void run(async () => { await api.accounting.send<Row>(company, 'crm/pantheon/settings', { ...form, crm_push_doc_type: form.crm_push_doc_type || null, crm_push_from: form.crm_push_from || null }); })}
      onSync={push} />
    {result && <div className="space-y-1 border-t border-slate-100 p-4 text-sm sm:px-5 dark:border-slate-800">
      <p>{t('ops_pushed')}: {result.pushed.length + result.relinked.length} · {t('pantheon_updated')}: {result.updated.length} · {t('crm_push_locked')}: {result.locked.length}</p>
      {result.waiting.slice(0, 20).map((w: Row) => <p key={w.id} className="text-xs text-amber-700 dark:text-amber-400">{w.title ?? w.id}: {(w.problems ?? []).map((p: string) => t(`crm_problem_${p.split(':')[0]}`) + (p.includes(':') ? p.slice(p.indexOf(':')) : '')).join(' · ')}</p>)}
    </div>}
  </Card>;
}
