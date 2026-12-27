import { formSubtitle } from '../../lib/formSubtitles';
import {useFormRecovery,restoreFormValue} from '../../hooks/useFormRecovery';
import { Files, Pencil } from 'lucide-react';
import { ui } from '../../i18n';
import { TableActionButton } from '../ui/TableActionButton';
import { DataTable } from '../ui/DataTable';
import { CargoReviewPanel } from './CargoReviewPanel';
import { Dialog } from '../ui/Dialog';
import { OrderDocumentPicker } from './OrderDocumentPicker';
import { useOpsCopy } from './opsCopy';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/api';
import { Button, CancelButton } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { InlineLoading } from '../ui/InlineDataState';

type Row = Record<string, any>;
const field = 'rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white';
const states: Record<string, string> = { pending: 'Nije započeto', in_progress: 'U toku', waiting_external: 'Čeka vanjski odgovor', blocked: 'Blokirano', completed: 'Završeno', not_applicable: 'Nije primjenjivo' };
const caseStates: Record<string, string> = { draft: 'Lokalni nacrt', submitted: 'Podneseno', received: 'Zaprimljeno', supplement_requested: 'Tražena dopuna', laboratory: 'Laboratorijska analiza', approved: 'Odobreno', partial: 'Djelimična odluka', rejected: 'Odbijeno', archived: 'Arhivirano' };
const controls: Record<string, string> = { health: 'Zdravstvena ispravnost', phyto: 'Fitosanitarna kontrola', quality: 'Kontrola kvalitete' };

export function OperationalCompliancePanel({ company, order, members = [], readOnly = false, onChange, compact = false, documentsInWorkspace = false, onOpenDocuments }: { documentsInWorkspace?: boolean; onOpenDocuments?:()=>void; compact?: boolean; company: number; order: number; members?: Row[]; readOnly?: boolean; onChange?:()=>void }) {
  const {lang,t,taskLabel}=useOpsCopy();
  const [data, setData] = useState<Row | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [documentsOpen,setDocumentsOpen]=useState(false);
  const [extra,setExtra]=useState(''),[extraReason,setExtraReason]=useState('');
  const [scope,setScope]=useState('company'),[showInactive,setShowInactive]=useState(false);
  const [item, setItem] = useState<Row | null>(null), [inspection, setInspection] = useState<Row | null>(null), [context, setContext] = useState<Row>({});
  const recovery19=useFormRecovery({module:"orders",formKey:"OperationalCompliancePanel",recordKey:String(order),companyId:company||undefined,submitPaths:[`^/accounting/${company}/ops/orders/${order}/(?:checklist|optional-tasks|inspections).*`]},{extra,extraReason,scope,item,inspection},recovered=>{setExtra((previous:any)=>restoreFormValue(previous,recovered.extra));setExtraReason((previous:any)=>restoreFormValue(previous,recovered.extraReason));setScope((previous:any)=>restoreFormValue(previous,recovered.scope));setItem((previous:any)=>restoreFormValue(previous,recovered.item));setInspection((previous:any)=>restoreFormValue(previous,recovered.inspection));},{active:true,scopeReady:!!(company)});

  const load = useCallback(async () => {
    const r = await api.accounting.get<Row>(company, `ops/orders/${order}/compliance`);
    setData(r.data);setScope(previous=>r.data.checklist.can_manage?previous:'mine'); setContext(Object.fromEntries(Object.entries(r.data.checklist.context||{}).filter(([key])=>!['cargo_review','intake','document_intake','supply_chain'].includes(key))));
  }, [company, order]);
  useEffect(() => { setData(null); setError(''); void load().catch(e => setError(String(e.message || e))); }, [load]);
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); setError(''); try { await fn(); await load(); onChange?.(); setItem(null); setInspection(null); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); } };
  const checklist = data?.checklist;
  const send = (path: string, body: unknown, method = 'POST') => api.accounting.send(company, `ops/orders/${order}/${path}`, body, method);
  if (!data) return error ? <Notice tone="bad">{error}</Notice> : <InlineLoading label={t('Učitavanje…')} />;
  const visibleItems = checklist.items.filter((x:Row)=>x.key!=='financial_review' && x.applicable!==false);
  const pending = visibleItems.filter((x:Row)=>!['completed','not_applicable'].includes(x.status));
  const next = pending.find((x:Row)=>x.status==='blocked') || pending.find((x:Row)=>x.can_edit) || pending[0];
  return <section className="space-y-4" aria-label={t("Transportne obaveze i operacije")}>
    {error && <Notice tone="bad">{error}</Notice>}
    {compact&&<section className="rounded-xl border border-sky-200 bg-sky-50 p-4 dark:border-sky-900 dark:bg-sky-950" aria-label={t('Naredna radnja')}>{next?<><p className="mt-1">{taskLabel(next)} · {t(next.next_action || next.exception_reason || states[next.status] || next.status)}</p><p className="mt-1 text-sm">{t('Odgovorna osoba')}: {members.find(m=>Number(m.id)===Number(next.responsible_user_id))?.name||t('Nije dodijeljeno')} · {t('Rok')}: {next.due_date?.slice(0,10)||'—'}</p>{!readOnly&&next.can_edit&&!next.system&&<Button size="sm" className="mt-2" disabled={busy} onClick={()=>{setError('');setItem({...next});}}>{t('Uredi')}</Button>}</>:<p>{t('Operativne provjere su završene. Provjerite isporuku i naplatu prije zatvaranja naloga.')}</p>}</section>}
    <details className="text-xs text-slate-500"><summary>{t('Podaci o provjeri')}</summary><p>{t("Verzija šablona:")}{checklist.template_version} {t("· Revizija:")}{checklist.revision}{t(". Potvrda stavke ne zatvara nalog i ne potvrđuje naplatu.")}</p></details>
    {compact&&!documentsInWorkspace&&<details className="rounded-xl border border-slate-200 p-3 dark:border-slate-700" open={pending.some((x:Row)=>x.key==='documents_received'||x.key==='documents')}><summary className="cursor-pointer font-semibold">{t('Prijem i provjera dokumentacije')}</summary><CargoReviewPanel company={company} order={order} documentIntake onChange={()=>{void load();onChange?.();}}/></details>}
    {documentsOpen&&<Dialog subtitle={formSubtitle(lang, 'receipt')} size="xl" title={t('Prijem i provjera dokumentacije')} onClose={()=>setDocumentsOpen(false)} closeLabel={t('Zatvori')}>{checklist.can_manage&&!readOnly&&<label className="mb-4 grid gap-1 text-sm">{t('Odgovorna osoba')}<select className={field} disabled={busy} value={checklist.items.find((x:Row)=>x.key==='documents_received')?.responsible_user_id||''} onChange={e=>void run(()=>api.transportOrders.action(order,'assign-documents',{revision:checklist.revision,responsible_user_id:Number(e.target.value)}))}><option value="">{t('Izaberi odgovornu osobu')}</option>{members.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}<CargoReviewPanel company={company} order={order} documentIntake onChange={()=>{void load();onChange?.();}}/></Dialog>}
    <details className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"><summary className="cursor-pointer font-semibold">{t("Roba, ruta i uslovi")}</summary>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">{[['route', t("Ruta")], ['goods', t("Roba")], ['incoterms', 'Incoterms']].map(([key, label]) => <label className="grid gap-1" key={key}>{t(label)}<input className={field} disabled={readOnly || busy || !checklist.can_manage} value={context[key] || ''} onChange={e => setContext({ ...context, [key]: e.target.value })} /></label>)}</div>
      <div className="my-3 flex flex-wrap gap-4">{[['inspection_required', t("Inspekcija primjenjiva")], ['dangerous_goods', t("Opasna roba")], ['temperature_controlled', t("Temperaturni režim")], ['export_required',t("Izvozna carina")], ['import_required',t("Uvozna carina")], ['transit_required','Tranzit / T1']].map(([key, label]) => <label key={key}><input type="checkbox" disabled={readOnly || busy || !checklist.can_manage} checked={!!context[key]} onChange={e => setContext({ ...context, [key]: e.target.checked })} /> {t(label)}</label>)}</div>
      <p className="mb-2 text-xs text-slate-500">{t("Promjena ovih podataka vraća završene provjere na ponovni pregled; ranije potvrde ostaju u historiji.")}</p>
      {!readOnly && checklist.can_manage && <Button type="button" size="sm" disabled={busy} onClick={() => void run(() => send('checklist', { revision: checklist.revision, fingerprint: checklist.fingerprint, context }, 'PATCH'))}>{t("Sačuvaj uslove i ponovo provjeri")}</Button>}
    </details>
    {checklist.can_manage&&!readOnly&&<details className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"><summary className="cursor-pointer text-sm font-semibold">{t('Dodaj dodatnu operaciju')}</summary><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="grid gap-1 text-sm">{t('Operacija')}<select className={field} value={extra} onChange={e=>setExtra(e.target.value)}><option value="">{t('Izaberi operaciju')}</option>{[...checklist.items.filter((item:Row)=>item.optional&&!item.plan_active),...Object.entries(data.optional_catalog||{}).filter(([key])=>!checklist.items.some((item:Row)=>item.key===key)).map(([key,value])=>({key,label:(value as string[])[0]}))].map((item:Row)=><option key={item.key} value={item.key}>{taskLabel(item)}</option>)}</select></label><label className="grid gap-1 text-sm">{t('Razlog / zahtjev robe')}<input className={field} value={extraReason} onChange={e=>setExtraReason(e.target.value)}/></label><Button size="sm" disabled={busy||!extra||extraReason.trim().length<5} onClick={()=>void run(()=>send('optional-tasks',{key:extra,reason:extraReason,revision:checklist.revision,fingerprint:checklist.fingerprint}))}>{t('Dodaj operaciju')}</Button></div></details>}
    <div className="flex flex-wrap items-center gap-2">{checklist.can_manage&&<Button size="sm" variant={scope==='company'?'primary':'outline'} onClick={()=>setScope('company')}>{t('Sve operacije')}</Button>}<Button size="sm" variant={scope==='mine'?'primary':'outline'} onClick={()=>setScope('mine')}>{t('Moji zadaci')}</Button><label className="ml-auto flex items-center gap-2 text-xs"><input type="checkbox" checked={showInactive} onChange={e=>setShowInactive(e.target.checked)}/>{t('Prikaži neprimjenjive')}</label></div>
    <div className="overflow-x-auto"><DataTable className="w-full text-left text-sm"><thead><tr>{[t("Stavka"), t("Odgovorna osoba"), t("Rok"), t("Naredna radnja"), t("Status"), ui(lang, 'Action', 'Action')].map((h, i) => <th className="p-2 last:text-right" key={i}>{h}</th>)}</tr></thead><tbody>
      {checklist.items.filter((x:Row)=>x.key!=='financial_review'&&(showInactive||x.applicable!==false)&&(scope==='company'||x.system||Number(x.responsible_user_id)===checklist.viewer_id)).map((x: Row) => <tr className="border-t border-slate-200 dark:border-slate-700" key={x.key}><td className="p-2">{taskLabel(x)}{x.required_documents?.length > 0 && <small className="block text-slate-500">{t("Dokumenti:")}{x.required_documents.map(t).join(', ')}</small>}{x.audience==='customer'&&<small className="block text-sky-600">{t('Obaveza kupca')}</small>}{x.system && <small className="block text-sky-600">{t("Potvrđuje sistem iz isporuke / računovodstva")}</small>}{x.needs_review && <span className="block text-amber-600">{t("Ponovni pregled")}</span>}</td>
        <td className="p-2">{members.find(m => Number(m.id) === Number(x.responsible_user_id))?.name || t("Nije dodijeljeno")}</td><td className="p-2">{x.due_date?.slice(0, 10) || '—'}</td><td className="max-w-56 p-2">{t(x.next_action || x.exception_reason || '—')}</td>
        <td className="p-2">{x.applicable === false ? t("Uslov nije primjenjiv") : t(states[x.status] || x.status)}{!x.system && x.completed_by_user_id && <small className="block">{t("Potvrdio #")}{x.completed_by_user_id} · {x.completed_at?.slice(0, 16)}</small>}</td>
        <td className="p-2 text-right">
          <div className="flex items-center justify-end gap-2">
            {x.key === 'documents_received' && (checklist.can_manage || Number(x.responsible_user_id) === checklist.viewer_id) && (
              <TableActionButton icon={Files} label={t('Dokumentacija')} onClick={() => onOpenDocuments ? onOpenDocuments() : setDocumentsOpen(true)} />
            )}
            {!readOnly && x.can_edit && !x.system && x.applicable !== false && (
              <TableActionButton icon={Pencil} label={t('Uredi')} disabled={busy} onClick={() => { setError(''); setItem({ ...x }); }} />
            )}
          </div>
        </td></tr>)}
    </tbody></DataTable></div>
    {item && <Dialog subtitle={formSubtitle(lang, 'task')} title={taskLabel(item)} closeLabel={t('Zatvori')} onClose={()=>setItem(null)} closeDisabled={busy} size="lg">{error&&<Notice tone="bad">{error}</Notice>}<form className="grid gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); void run(() => send('checklist', { revision: checklist.revision, fingerprint: checklist.fingerprint, items: [item] }, 'PATCH')); }}>
      <label className="grid gap-1">{t("Status")}<select className={field} value={item.status} onChange={e => setItem({ ...item, status: e.target.value })}>{Object.entries(states).filter(([k]) => k !== 'not_applicable' || checklist.source === 'ops_order').map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}</select></label>
      <label className="grid gap-1">{t("Odgovorna osoba")}<select className={field} disabled={!checklist.can_manage} value={item.responsible_user_id || ''} onChange={e => setItem({ ...item, responsible_user_id: e.target.value ? Number(e.target.value) : null })}><option value="">{t("Nije dodijeljeno")}</option>{members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
      <label className="grid gap-1">{t("Rok")}<input className={field} type="date" value={item.due_date?.slice(0, 10) || ''} onInput={e => setItem({ ...item, due_date: e.currentTarget.value || null })} onChange={e => setItem({ ...item, due_date: e.target.value || null })} /></label>
      <label className="grid gap-1">{t("Naredna radnja")}<input className={field} maxLength={1000} value={item.next_action || ''} onChange={e => setItem({ ...item, next_action: e.target.value })} /></label>
      <OrderDocumentPicker onBusy={setBusy} company={company} order={order} documents={data.documents} value={item.document_ids||[]} onChange={ids=>setItem({...item,document_ids:ids})} onDocuments={docs=>setData({...data,documents:docs})} disabled={busy}/>
      <label className="grid gap-1">{t("Dokaz / napomena")}<textarea className={field} value={item.action_value || ''} onChange={e => setItem({ ...item, action_value: e.target.value })} /></label>
      <label className="grid gap-1">{t("Razlog blokade ili izuzetka")}<textarea className={field} value={item.exception_reason || ''} onChange={e => setItem({ ...item, exception_reason: e.target.value })} /></label>
      <div className="flex items-center justify-end gap-2 sm:col-span-2">
        <CancelButton size="sm" variant="ghost" onClick={() => setItem(null)}>{t('Odustani')}</CancelButton>
        <Button size="sm" disabled={busy} type="submit">{t('Sačuvaj')}</Button>
      </div>
    </form></Dialog>}
    <details className="rounded-xl border border-slate-200 p-3 dark:border-slate-700" open={!!context.inspection_required||data.inspections.length>0}><summary className="cursor-pointer font-semibold">{t('Inspekcije i posebne kontrole')}</summary><div className="mt-3 space-y-3">
    <div className="flex items-center justify-between"><h3 className="font-bold">{t("BIMS — inspekcijski predmeti")}</h3>{!readOnly && checklist.can_manage && <Button type="button" size="sm" disabled={busy} onClick={() => setInspection({ revision: 0, local_key: crypto.randomUUID(), control_type: 'health', status: 'draft', document_ids: [], item_outcomes: [] })}>{t("Novi predmet")}</Button>}</div>
    <Notice tone="info">{t("Ručna evidencija: ovdje se ništa ne šalje BIMS-u. Inspekcijska odluka, carinsko puštanje i status transporta vode se odvojeno.")}</Notice>
    {data.inspections.map((x: Row) => <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700" key={x.id}><div><strong>{t(controls[x.control_type])} · {x.external_reference || t("Bez vanjske reference")}</strong><p className="text-sm">{t(caseStates[x.status])} · {x.authority || t("Nadležni organ nije unesen")}</p><p className="text-xs text-slate-500">{x.next_action || t("Nema naredne radnje")} · {x.due_at || t("Bez roka")}</p></div>{!readOnly && (checklist.can_manage||Number(x.responsible_user_id)===checklist.viewer_id) && <Button type="button" size="sm" variant="outline" onClick={() => setInspection({ ...x })}>{t("Uredi predmet")}</Button>}</div>)}
    {inspection && <form className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); void run(() => send('inspections', { ...inspection, document_ids: inspection.document_ids.map(Number) })); }}>
      <label className="grid gap-1">{t("Vrsta kontrole")}<select className={field} value={inspection.control_type} onChange={e => setInspection({ ...inspection, control_type: e.target.value })}>{Object.entries(controls).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}</select></label>
      <label className="grid gap-1">{t("Evidentirani status")}<select className={field} value={inspection.status} onChange={e => setInspection({ ...inspection, status: e.target.value })}>{Object.entries(caseStates).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}</select></label>
      {[['external_reference',t("Službena referenca")],['authority',t("Nadležni organ")],['next_action',t("Naredna radnja")]].map(([k, label]) => <label className="grid gap-1" key={k}>{t(label)}<input className={field} value={inspection[k] || ''} onChange={e => setInspection({ ...inspection, [k]: e.target.value })} /></label>)}
      <label className="grid gap-1">{t("Rok")}<input className={field} type="datetime-local" value={inspection.due_at?.replace(' ', 'T').slice(0, 16) || ''} onInput={e => setInspection({ ...inspection, due_at: e.currentTarget.value || null })} onChange={e => setInspection({ ...inspection, due_at: e.target.value || null })} /></label>
      <label className="grid gap-1">{t("Odgovorna osoba")}<select className={field} value={inspection.responsible_user_id || ''} onChange={e => setInspection({ ...inspection, responsible_user_id: e.target.value ? Number(e.target.value) : null })}><option value="">{t("Nije dodijeljeno")}</option>{members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
      <OrderDocumentPicker onBusy={setBusy} company={company} order={order} documents={data.documents} value={inspection.document_ids||[]} onChange={ids=>setInspection({...inspection,document_ids:ids})} onDocuments={docs=>setData({...data,documents:docs})} disabled={busy}/>
      <label className="grid gap-1 sm:col-span-2">{t("Napomena")}<textarea className={field} value={inspection.note || ''} onChange={e => setInspection({ ...inspection, note: e.target.value })} /></label>
      {inspection.status === 'partial' && <div className="space-y-2 sm:col-span-2"><p>{t("Ishodi po stavkama")}</p>{inspection.item_outcomes.map((x: Row, i: number) => <div className="flex gap-2" key={i}><input className={field} placeholder={t("Oznaka stavke")} value={x.item} onChange={e => setInspection({ ...inspection, item_outcomes: inspection.item_outcomes.map((o: Row, n: number) => n === i ? { ...o, item: e.target.value } : o) })} /><select className={field} value={x.outcome} onChange={e => setInspection({ ...inspection, item_outcomes: inspection.item_outcomes.map((o: Row, n: number) => n === i ? { ...o, outcome: e.target.value } : o) })}>{['pending','approved','rejected'].map(s => <option key={s}>{s}</option>)}</select></div>)}<Button type="button" size="sm" variant="outline" onClick={() => setInspection({ ...inspection, item_outcomes: [...inspection.item_outcomes, { item: '', outcome: 'pending' }] })}>{t("Dodaj stavku")}</Button></div>}
      <div className="flex items-center justify-end gap-2 sm:col-span-2">
        <CancelButton size="sm" variant="ghost" onClick={() => setInspection(null)}>{t('Odustani')}</CancelButton>
        <Button type="submit" size="sm" disabled={busy}>{t('Sačuvaj predmet')}</Button>
      </div>
    </form>}
    </div></details>
    <details className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"><summary className="cursor-pointer font-semibold">{t('Ostali dokumenti naloga')}</summary><OrderDocumentPicker onBusy={setBusy} company={company} order={order} documents={data.documents} selectable={false} value={[]} onChange={()=>{}} onDocuments={docs=>setData({...data,documents:docs})} disabled={readOnly||busy}/></details>
    <details className="text-xs text-slate-500"><summary>{t("Historija aktivnosti")}</summary>{data.audit.map((x: Row) => <p key={x.id}>{x.created_at} · {x.entity} #{x.entity_id} · {x.action} {t("· korisnik #")}{x.actor_id}</p>)}</details>
  </section>;
}
