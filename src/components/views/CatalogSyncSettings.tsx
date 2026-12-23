import {useFormRecovery,restoreFormValue} from '../../hooks/useFormRecovery';
import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';

import { api } from '../../services/api';
import { ProfileToggle } from './profile/ProfileForm';
import { IntegrationActions } from './profile/IntegrationActions';
import { Card } from '../ui/Card';
import { Label, TextField } from '../modals/AddWarehouseModal/fields';
import type { Row } from './accounting/shared';

/** Catalogue <-> PANTHEON tHE_SetItem (PantheonCatalogSync): which item sets are pulled, and where new products are pushed. */
export function CatalogSyncSettings({ company, t, fail }: { company: number; t: (k: string) => string; fail: (e: unknown) => void }) {
  const [form, setForm] = useState<Row>({ catalog_item_sets: 'USL,OPR', catalog_push_enabled: false, catalog_push_item_set: '' });
  const [ready, setReady] = useState(false); const [busy, setBusy] = useState(false); const [result, setResult] = useState<Row | null>(null); const [last, setLast] = useState('');
  const recovery22=useFormRecovery({module:"catalog",formKey:"CatalogSyncSettings",recordKey:'new',companyId:company||undefined,submitPaths:[`^/accounting/${company}/catalog/.*settings.*$`]},{form},recovered=>{setForm((previous:any)=>restoreFormValue(previous,recovered.form));},{active:true,scopeReady:!!(company)&&(ready)});

  useEffect(() => {
    api.accounting.get<Row | null>(company, 'catalog/pantheon/settings').then(r => { if (!r.data) return; setReady(true); setLast(String(r.data.last_catalog_sync_at ?? ''));
      setForm({ catalog_item_sets: r.data.catalog_item_sets ?? '', catalog_push_enabled: !!r.data.catalog_push_enabled, catalog_push_item_set: r.data.catalog_push_item_set ?? '' }); }).catch(() => undefined);
  }, [company]);
  const run = async (fn: () => Promise<void>) => { if (busy) return; setBusy(true); try { await fn(); } catch (e) { fail(e); } finally { setBusy(false); } };
  const sync = (write: boolean) => run(async () => setResult((await api.accounting.send<Row>(company, 'catalog/pantheon/sync', { write })).data));
  if (!ready) return null;
  return <Card className="shadow-none" contentClassName="p-0"
    icon={Package} subtitle={t('catalog_sync_note')} title={<h3 className="font-black">{t('catalog_sync_title')}</h3>}>
    <div className="space-y-4 p-4 sm:p-5">
      <ProfileToggle icon={Package} title={t('catalog_push_enabled')} checked={!!form.catalog_push_enabled} disabled={busy}
        onChange={value => setForm({ ...form, catalog_push_enabled: value })} />
      {last && <p className="text-xs text-slate-500">{`${t('crm_last_sync')}: ${last.slice(0, 16).replace('T', ' ')}`}</p>}
      <div className="grid items-end gap-4 sm:grid-cols-2">
        <label className="block min-w-0"><Label>{t('catalog_item_sets')}</Label><TextField value={form.catalog_item_sets} placeholder="USL,OPR" onChange={e => setForm({ ...form, catalog_item_sets: e.target.value.toUpperCase().replace(/\s/g, '') })} /></label>
        <label className="block min-w-0"><Label>{t('catalog_push_item_set')}</Label><TextField value={form.catalog_push_item_set} maxLength={3} placeholder="USL" onChange={e => setForm({ ...form, catalog_push_item_set: e.target.value.toUpperCase() })} /></label>
      </div>
    </div>
    <IntegrationActions t={t} busy={busy} canSync={true}
      onSave={() => void run(async () => { await api.accounting.send<Row>(company, 'catalog/pantheon/settings', { ...form, catalog_item_sets: form.catalog_item_sets || null, catalog_push_item_set: form.catalog_push_item_set || null }); })}
      onSync={sync} />
    {result && <div className="space-y-1 border-t border-slate-100 p-4 text-sm sm:px-5 dark:border-slate-800">
      <p>{t('catalog_pulled')}: {result.pulled} (+{result.created}) · {t('ops_pushed')}: {result.pushed.length} · {t('pantheon_linked')}: {result.linked.length}</p>
      {result.waiting.slice(0, 20).map((w: Row) => <p key={w.code} className="text-xs text-amber-700 dark:text-amber-400">{w.code}: {(w.problems ?? []).map((p: string) => t(`crm_problem_${p}`)).join(' · ')}</p>)}
    </div>}
  </Card>;
}
