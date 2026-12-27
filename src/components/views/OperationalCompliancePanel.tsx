import { formSubtitle } from '../../lib/formSubtitles';
import { formatDate } from '../../lib/dates';
import {useFormRecovery,restoreFormValue} from '../../hooks/useFormRecovery';
import { Files, Pencil } from 'lucide-react';
import { ui } from '../../i18n';
import { TableActionButton } from '../ui/TableActionButton';
import { TableText } from '../ui/DataTable';
import { RecordTable, type RecordColumn } from '../ui/RecordTable';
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
const summaryClass = 'cursor-pointer text-sm leading-5 font-semibold';
const field = 'rounded-lg border border-slate-300 bg-white p-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white';
const states: Record<string, string> = { pending: 'Nije započeto', in_progress: 'U toku', waiting_external: 'Čeka vanjski odgovor', blocked: 'Blokirano', completed: 'Završeno', not_applicable: 'Nije primjenjivo' };
const caseStates: Record<string, string> = { draft: 'Lokalni nacrt', submitted: 'Podneseno', received: 'Zaprimljeno', supplement_requested: 'Tražena dopuna', laboratory: 'Laboratorijska analiza', approved: 'Odobreno', partial: 'Djelimična odluka', rejected: 'Odbijeno', archived: 'Arhivirano' };
const controls: Record<string, string> = { health: 'Zdravstvena ispravnost', phyto: 'Fitosanitarna kontrola', quality: 'Kontrola kvalitete' };

export function OperationalCompliancePanel({ company, order, members = [], readOnly = false, onChange, compact = false, documentsInWorkspace = false, onOpenDocuments }: { documentsInWorkspace?: boolean; onOpenDocuments?:()=>void; compact?: boolean; company: number; order: number; members?: Row[]; readOnly?: boolean; onChange?:()=>void }) {
  const {lang,t,taskLabel}=useOpsCopy();
  const [data, setData] = useState<Row | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const [documentsOpen,setDocumentsOpen]=useState(false);
  const [extra,setExtra]=useState(''),[extraReason,setExtraReason]=useState('');
  const [item, setItem] = useState<Row | null>(null), [inspection, setInspection] = useState<Row | null>(null);
  useFormRecovery({module:"orders",formKey:"OperationalCompliancePanel",recordKey:String(order),companyId:company||undefined,submitPaths:[`^/accounting/${company}/ops/orders/${order}/(?:checklist|optional-tasks|inspections).*`]},{extra,extraReason,item,inspection},recovered=>{setExtra((previous:any)=>restoreFormValue(previous,recovered.extra));setExtraReason((previous:any)=>restoreFormValue(previous,recovered.extraReason));setItem((previous:any)=>restoreFormValue(previous,recovered.item));setInspection((previous:any)=>restoreFormValue(previous,recovered.inspection));},{active:true,scopeReady:!!(company)});

  const load = useCallback(async () => {
    const r = await api.accounting.get<Row>(company, `ops/orders/${order}/compliance`);
    setData(r.data);
  }, [company, order]);
  useEffect(() => { setData(null); setError(''); void load().catch(e => setError(String(e.message || e))); }, [load]);
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); setError(''); try { await fn(); await load(); onChange?.(); setItem(null); setInspection(null); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); } };
  const checklist = data?.checklist;
  const send = (path: string, body: unknown, method = 'POST') => api.accounting.send(company, `ops/orders/${order}/${path}`, body, method);
  if (!data) return error ? <Notice tone="bad">{error}</Notice> : <InlineLoading label={t('Učitavanje…')} />;
  const visibleItems = checklist.items.filter((x:Row)=>x.key!=='financial_review' && x.applicable!==false);
  const pending = visibleItems.filter((x:Row)=>!['completed','not_applicable'].includes(x.status));
  const rows = visibleItems.filter((row: Row) => checklist.can_manage || row.system || Number(row.responsible_user_id) === checklist.viewer_id);
  const columns: RecordColumn<Row>[] = [
    { key: 'task', header: t('Stavka'), render: row => <>
      <TableText>{taskLabel(row)}</TableText>
      {row.required_documents?.length > 0 && <small className="block text-slate-500">
        <TableText>{`${t('Dokumenti:')} ${row.required_documents.map(t).join(', ')}`}</TableText>
      </small>}
      {row.audience === 'customer' && <small className="block text-sky-600"><TableText>{t('Obaveza kupca')}</TableText></small>}
      {row.system && <small className="block text-sky-600"><TableText>{t('Potvrđuje sistem iz isporuke / računovodstva')}</TableText></small>}
      {row.needs_review && <span className="block text-amber-600"><TableText>{t('Ponovni pregled')}</TableText></span>}
    </> },
    { key: 'owner', header: t('Odgovorna osoba'), className: 'w-[16%]',
      render: row => members.find(member => Number(member.id) === Number(row.responsible_user_id))?.name || t('Nije dodijeljeno') },
    { key: 'due', header: t('Rok'), className: 'w-24 tabular-nums', render: row => formatDate(row.due_date?.slice(0, 10), lang) },
    { key: 'next', header: t('Naredna radnja'), className: 'w-[24%]',
      render: row => <TableText className="max-w-none">{t(row.next_action || row.exception_reason || '—')}</TableText> },
    { key: 'status', header: t('Status'), className: 'w-[20%]', render: row => <>
      <TableText>{row.applicable === false ? t('Uslov nije primjenjiv') : t(states[row.status] || row.status)}</TableText>
      {!row.system && row.completed_by_user_id && <small className="block">
        <TableText>{`${t('Potvrdio #')}${row.completed_by_user_id} · ${formatDate(row.completed_at, lang, true)}`}</TableText>
      </small>}
    </> },
    { key: 'action', header: ui(lang, 'Action', 'Action'), align: 'right', className: 'w-44', render: row => (
      <div className="flex flex-wrap items-center justify-end gap-2">
        {row.key === 'documents_received' && (checklist.can_manage || Number(row.responsible_user_id) === checklist.viewer_id) && (
          <TableActionButton icon={Files} label={t('Dokumentacija')} onClick={() => onOpenDocuments ? onOpenDocuments() : setDocumentsOpen(true)} />
        )}
        {!readOnly && row.can_edit && !row.system && row.applicable !== false && (
          <TableActionButton icon={Pencil} label={t('Uredi')} disabled={busy} onClick={() => { setError(''); setItem({ ...row }); }} />
        )}
      </div>
    ) },
  ];
  return <section className="space-y-4" aria-label={t("Transportne obaveze i operacije")}>
    {error && <Notice tone="bad">{error}</Notice>}
    {compact&&!documentsInWorkspace&&<details className="rounded-xl border border-slate-200 p-3 dark:border-slate-700" open={pending.some((x:Row)=>x.key==='documents_received'||x.key==='documents')}><summary className={summaryClass}>{t('Prijem i provjera dokumentacije')}</summary><CargoReviewPanel company={company} order={order} documentIntake onChange={()=>{void load();onChange?.();}}/></details>}
    {documentsOpen&&<Dialog subtitle={formSubtitle(lang, 'receipt')} size="xl" title={t('Prijem i provjera dokumentacije')} onClose={()=>setDocumentsOpen(false)} closeLabel={t('Zatvori')}>{checklist.can_manage&&!readOnly&&<label className="mb-4 grid gap-1 text-sm">{t('Odgovorna osoba')}<select className={field} disabled={busy} value={checklist.items.find((x:Row)=>x.key==='documents_received')?.responsible_user_id||''} onChange={e=>void run(()=>api.transportOrders.action(order,'assign-documents',{revision:checklist.revision,responsible_user_id:Number(e.target.value)}))}><option value="">{t('Izaberi odgovornu osobu')}</option>{members.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}<CargoReviewPanel company={company} order={order} documentIntake onChange={()=>{void load();onChange?.();}}/></Dialog>}
    <RecordTable dense fixedLayout minWidth="min-w-[960px]" rows={rows} columns={columns} rowKey={row => row.key} empty={t('Nema stavki.')} />
    {checklist.can_manage&&!readOnly&&<details className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"><summary className={summaryClass}>{t('Dodaj dodatnu operaciju')}</summary><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="grid gap-1 text-sm">{t('Operacija')}<select className={field} value={extra} onChange={e=>setExtra(e.target.value)}><option value="">{t('Izaberi operaciju')}</option>{[...checklist.items.filter((item:Row)=>item.optional&&!item.plan_active),...Object.entries(data.optional_catalog||{}).filter(([key])=>!checklist.items.some((item:Row)=>item.key===key)).map(([key,value])=>({key,label:(value as string[])[0]}))].map((item:Row)=><option key={item.key} value={item.key}>{taskLabel(item)}</option>)}</select></label><label className="grid gap-1 text-sm">{t('Razlog / zahtjev robe')}<input className={field} value={extraReason} onChange={e=>setExtraReason(e.target.value)}/></label><Button size="sm" disabled={busy||!extra||extraReason.trim().length<5} onClick={()=>void run(()=>send('optional-tasks',{key:extra,reason:extraReason,revision:checklist.revision,fingerprint:checklist.fingerprint}))}>{t('Dodaj operaciju')}</Button></div></details>}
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
    <details className="rounded-xl border border-slate-200 p-3 dark:border-slate-700" open={!!checklist.context?.inspection_required||data.inspections.length>0}><summary className={summaryClass}>{t('Inspekcije i posebne kontrole')}</summary><div className="mt-3 space-y-3">
    <div className="flex items-center justify-between"><h3 className="font-bold">{t("BIMS — inspekcijski predmeti")}</h3>{!readOnly && checklist.can_manage && <Button type="button" size="sm" disabled={busy} onClick={() => setInspection({ revision: 0, local_key: crypto.randomUUID(), control_type: 'health', status: 'draft', document_ids: [], item_outcomes: [] })}>{t("Novi predmet")}</Button>}</div>
    <Notice tone="info">{t("Ručna evidencija: ovdje se ništa ne šalje BIMS-u. Inspekcijska odluka, carinsko puštanje i status transporta vode se odvojeno.")}</Notice>
    {data.inspections.map((x: Row) => <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700" key={x.id}><div><strong>{t(controls[x.control_type])} · {x.external_reference || t("Bez vanjske reference")}</strong><p className="text-sm">{t(caseStates[x.status])} · {x.authority || t("Nadležni organ nije unesen")}</p><p className="text-xs text-slate-500">{x.next_action || t("Nema naredne radnje")} · {x.due_at ? formatDate(x.due_at, lang, true) : t("Bez roka")}</p></div>{!readOnly && (checklist.can_manage||Number(x.responsible_user_id)===checklist.viewer_id) && <Button type="button" size="sm" variant="outline" onClick={() => setInspection({ ...x })}>{t("Uredi predmet")}</Button>}</div>)}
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
  </section>;
}
