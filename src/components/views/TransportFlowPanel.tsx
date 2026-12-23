import {useFormRecovery,restoreFormValue} from '../../hooks/useFormRecovery';
import { Card } from '../ui/Card';
import { RecordTable, type RecordColumn } from '../ui/RecordTable';
import { emptyOverviewFilters, OperationsOverviewFilters } from './OperationsOverviewFilters';
import { OrderDocumentPicker } from './OrderDocumentPicker';
import { documentCopy, useOpsCopy } from './opsCopy';
import type { TransportType } from '../modals/PostLoadModal/types';
import { useEffect, useRef, useState } from 'react';
import { api } from '../../services/api';
import { Button } from '../ui/Button';
import { StatusBadge, type StatusTone } from '../ui/StatusBadge';
import { ClipboardList, Plane, Route, Ship, Train, Truck, Warehouse, type LucideIcon } from 'lucide-react';
import { Notice } from '../ui/Notice';
import { InlineLoading } from '../ui/InlineDataState';

type Row = Record<string, any>;
const postLoadModes: Record<TransportType,string> = { road: 'Cestovni transport', sea: 'Pomorski transport', air: 'Avionski transport', rail: 'Željeznički transport', warehouse: 'Skladištenje' };
export const transportModes: Record<string,string> = {...postLoadModes,multimodal:'multimodal',customs:'Carinska usluga'};
export const transportModeIcons: Record<string, LucideIcon> = {
  road: Truck, sea: Ship, air: Plane, rail: Train, warehouse: Warehouse, multimodal: Route, customs: ClipboardList,
};
const payments: Record<string, string> = { uninvoiced:'Nefakturisano', unposted:'Čeka izdavanje / knjiženje', unpaid:'Neplaćeno', partial:'Djelimično plaćeno', paid:'Plaćeno' };
const problems: Record<string, string> = {inquiry_not_confirmed:'Confirm the inquiry before starting operations.',billing_amendment_review:'Accounting must reconcile invoicing with the accepted revised price.',cargo_review:'Customer acceptance of the urgent cargo and price amendment is required.', checklist:'Završite primjenjive operativne provjere.', inspections:'Provjerite inspekcijske odluke i dokaze.', missing_pod:'Nedostaje potvrda POD.', delivery_not_confirmed:'Potvrdite cijelu isporuku i sve dionice.', payment_uninvoiced:'Računovodstvo još nije potvrdilo fakturisanje ove usluge.', payment_unposted:'Čeka se potvrda iz Računovodstva.', payment_unpaid:'Usluga još nije naplaćena.', payment_partial:'Preostala je djelimična naplata.', incomplete_billing:'Fakturisani iznos još ne pokriva ugovorenu uslugu.', invoice_currency_review:'Valuta fakture i naloga traži računovodstveni pregled.' };
const flowPhase=(key:string):string=>({booking:'Booking',goods_documents:'Roba i dokumentacija',pickup:'Preuzimanje',customs_export:'Izvozna carina',transport:'Transport',transit:'Tranzit / NCTS',customs_import:'Uvozna carina',delivery:'Finalna dostava / POD'} as Record<string,string>)[key]||key;
const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900';

export function SettlementSummary({ state }: { state: Row }) {
  const {t}=useOpsCopy();
  return <section className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900" aria-label={t("Isporuka i naplata")}>
    <div className="grid gap-3 sm:grid-cols-3">{[['Transport', state.transport === 'delivered' ? t("Isporučen") : state.transport === 'in_progress' ? t("U toku") : t("Planiran")], [t("Naplata"), payments[state.payment] || state.payment], [t("Transportni nalog"), state.order === 'review_required' ? t("Potreban ponovni pregled") : state.order === 'finished' ? t("Završen") : state.order === 'cancelled' ? t("Otkazan") : state.order === 'awaiting_finance' ? t("Otvoren · čeka finansije") : t("Otvoren")]].map(([label, value]) => <div key={t(label)}><p className="text-xs font-bold uppercase tracking-wider text-slate-500">{t(label)}</p><p className="mt-1 font-bold">{t(value)}</p></div>)}</div>
    <p className="text-xs text-slate-500">{t("Naplata je status samo za čitanje iz Računovodstva. Završetak traži isporuku, naplatu i završene operativne kontrole.")}</p>
    {state.problems?.length > 0 && <ul className="space-y-1 text-sm text-amber-700 dark:text-amber-300">{state.problems.map((p: string) => <li key={p}>{t(problems[p] || p)}</li>)}</ul>}

  </section>;
}

export function TransportFlowPanel({ company, order, flow, settlement, members, readOnly, canUpdateTransit = false, onChange }: { company:number; order:number; flow:Row; settlement:Row; members:Row[]; readOnly:boolean; canUpdateTransit?:boolean; onChange:()=>void }) {
  const {t}=useOpsCopy();
  const [permissions,setPermissions]=useState<Row>({can_manage:false,viewer_id:0});
  const [draft, setDraft] = useState<Row>(flow), [documents, setDocuments] = useState<Row[]>([]), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const recovery17=useFormRecovery({module:"orders",formKey:"TransportFlowPanel",recordKey:String(order),companyId:company||undefined,submitPaths:[`^/accounting/${company}/ops/orders/${order}/(?:flow|transport-flow)$`]},{draft},recovered=>{setDraft((previous:any)=>restoreFormValue(previous,recovered.draft));},{active:!readOnly,scopeReady:!!(company)});

  useEffect(() => { setDraft(flow); }, [flow]);
  useEffect(() => { void api.accounting.get<Row>(company, `ops/orders/${order}/compliance`).then(r => {setDocuments(r.data.documents);setPermissions(r.data.checklist);}).catch(e => setError(e.message)); }, [company, order]);
  const run = async (fn:()=>Promise<unknown>) => { setBusy(true); setError(''); try { await fn(); onChange(); } catch(e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); } };
  const hold=['pending_customer','rejected'].includes(permissions.context?.cargo_review?.status);
  const canEdit=(entry:Row)=>permissions.can_manage||(permissions.viewer_id>0&&Number(entry.responsible_user_id)===permissions.viewer_id);
  const updateLeg = (index:number, key:string, value:unknown) => setDraft({ ...draft, legs:draft.legs.map((leg:Row, i:number)=>i===index ? {...leg,[key]:value} : leg) });
  const updateTransit = (index:number, key:string, value:unknown) => setDraft({ ...draft, transit:draft.transit.map((item:Row, i:number)=>i===index ? {...item,[key]:value} : item) });
  const evidence = (ids:number[], change:(ids:number[])=>void, allowClosed=false, forbidden=false) => <OrderDocumentPicker onBusy={setBusy} company={company} order={order} documents={documents} value={ids||[]} onChange={change} onDocuments={setDocuments} disabled={hold||(readOnly&&!allowClosed)||busy||forbidden}/>;
  return <section className="space-y-4" aria-label={t("Tok transportnog naloga")}>
    {error && <Notice tone="bad">{error}</Notice>}
    <SettlementSummary state={settlement}/>
    <p className="text-xs text-slate-500">{t("Operativne usluge istog naloga / upita. Svaka usluga ima svoju relaciju, odgovornu osobu, rok i dokumente.")}</p>
    <div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1 text-sm">{t("Vrsta transporta")}<select className={field} disabled={hold||readOnly || busy || !permissions.can_manage} value={draft.transport_type} onChange={e=>setDraft({...draft,transport_type:e.target.value,variant:null})}>{Object.entries(transportModes).map(([k,v])=><option key={k} value={k}>{t(v)}</option>)}</select></label><label className="grid gap-1 text-sm">{t("Varijanta")}<select className={field} disabled={hold||readOnly || busy || !permissions.can_manage} value={draft.variant || ''} onChange={e=>setDraft({...draft,variant:e.target.value || null})}><option value="">Standard</option>{(['sea','rail'].includes(draft.transport_type) ? ['FCL','LCL'] : draft.transport_type === 'road' ? ['FTL','LTL'] : []).map(v=><option key={t(v)}>{t(v)}</option>)}</select></label></div>
    <div className="flex items-center justify-between"><h3 className="font-bold">{t("Operativne usluge")}</h3>{!readOnly && permissions.can_manage && <Button size="sm" variant="outline" onClick={()=>setDraft({...draft,legs:[...draft.legs,{key:crypto.randomUUID(),mode:draft.transport_type==='multimodal'?'road':draft.transport_type,from:'',to:'',status:'planned',document_ids:[]}]})}>{t("Dodaj uslugu")}</Button>}</div>
    {draft.legs.map((leg:Row,i:number)=><div key={leg.key} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-3 dark:border-slate-700">
      {['from','to'].map(k=><label key={k} className="grid gap-1 text-xs">{k==='from'?t("Polazište"):t("Odredište")}<input className={field} disabled={hold||readOnly||busy||!canEdit(leg)} value={leg[k]} onChange={e=>updateLeg(i,k,e.target.value)}/></label>)}
      <label className="grid gap-1 text-xs">Transport<select className={field} disabled={hold||readOnly||busy||!canEdit(leg)} value={leg.mode} onChange={e=>setDraft({...draft,legs:draft.legs.map((x:Row,n:number)=>n===i?{...x,mode:e.target.value,variant:null}:x)})}>{Object.entries(transportModes).filter(([k])=>k!=='multimodal').map(([k,v])=><option key={k} value={k}>{t(v)}</option>)}</select></label>
      <label className="grid gap-1 text-xs">{t("Varijanta usluge")}<select className={field} disabled={hold||readOnly||busy||!canEdit(leg)} value={leg.variant||''} onChange={e=>updateLeg(i,'variant',e.target.value||null)}><option value="">Standard</option>{(['sea','rail'].includes(leg.mode)?['FCL','LCL']:leg.mode==='road'?['FTL','LTL']:[]).map(v=><option key={t(v)}>{t(v)}</option>)}</select></label>
      <label className="grid gap-1 text-xs">{t("Status dionice")}<select className={field} disabled={hold||readOnly||busy||!canEdit(leg)} value={leg.status} onChange={e=>updateLeg(i,'status',e.target.value)}>{[['planned',t("Planirana")],['in_progress',t("U toku")],['delivered',t("Isporučena")]].map(([k,v])=><option key={k} value={k}>{t(v)}</option>)}</select></label>
      <label className="grid gap-1 text-xs">{t("Odgovorna osoba")}<select className={field} disabled={hold||readOnly||busy||!permissions.can_manage} value={leg.responsible_user_id||''} onChange={e=>updateLeg(i,'responsible_user_id',e.target.value?Number(e.target.value):null)}><option value="">{t("Nije dodijeljeno")}</option>{members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
      <label className="grid gap-1 text-xs">{t("Rok")}<input className={field} type="date" disabled={hold||readOnly||busy||!canEdit(leg)} value={leg.due_date?.slice(0,10)||''} onInput={e=>updateLeg(i,'due_date',e.currentTarget.value||null)} onChange={e=>updateLeg(i,'due_date',e.target.value||null)}/></label>
      {evidence(leg.document_ids,ids=>updateLeg(i,'document_ids',ids),false,!canEdit(leg))}{!readOnly && permissions.can_manage && <Button size="sm" variant="ghost" onClick={()=>setDraft({...draft,legs:draft.legs.filter((_:Row,n:number)=>n!==i)})}>{t("Ukloni uslugu")}</Button>}
    </div>)}
    <div className="flex items-center justify-between"><h3 className="font-bold">{t("Tranzit / NCTS")}</h3>{(!readOnly || canUpdateTransit) && permissions.can_manage && <Button size="sm" variant="outline" onClick={()=>setDraft({...draft,transit:[...draft.transit,{key:crypto.randomUUID(),status:'draft',document_ids:[]}]})}>{t("Dodaj tranzitni predmet")}</Button>}</div>
    <p className="text-xs text-slate-500">{t("Ručne reference i dokazi iz deklarant.ai. UIO adapter čeka buduću integraciju. Završetak komercijalnog naloga ne razdužuje tranzit.")}</p>
    {draft.transit.map((item:Row,i:number)=><div key={item.key} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-3 dark:border-slate-700">{[['lrn','LRN'],['mrn','MRN'],['next_action',t("Naredna radnja")]].map(([k,label])=><label className="grid gap-1 text-xs" key={k}>{t(label)}<input className={field} disabled={hold||(readOnly && !canUpdateTransit)||busy||!canEdit(item)} value={item[k]||''} onChange={e=>updateTransit(i,k,e.target.value)}/></label>)}
      <label className="grid gap-1 text-xs">{t("Službeni status")}<select className={field} disabled={hold||(readOnly && !canUpdateTransit)||busy||!canEdit(item)} value={item.status} onChange={e=>updateTransit(i,'status',e.target.value)}>{[['draft',t("Nacrt")],['prepared',t("Pripremljeno")],['received',t("Zaprimljeno")],['released',t("Pušteno")],['discharged',t("Razduženo")]].map(([k,v])=><option key={k} value={k}>{t(v)}</option>)}</select></label>
      <label className="grid gap-1 text-xs">{t("Dionica")}<select className={field} disabled={hold||(readOnly && !canUpdateTransit)||busy||!canEdit(item)} value={item.leg_key||''} onChange={e=>updateTransit(i,'leg_key',e.target.value||null)}><option value="">{t("Cijeli nalog")}</option>{draft.legs.map((leg:Row)=><option key={leg.key} value={leg.key}>{leg.from} → {leg.to}</option>)}</select></label>
      <label className="grid gap-1 text-xs">{t("Odgovorna osoba tranzita")}<select className={field} disabled={hold||(readOnly&&!canUpdateTransit)||busy||!permissions.can_manage} value={item.responsible_user_id||''} onChange={e=>updateTransit(i,'responsible_user_id',e.target.value?Number(e.target.value):null)}><option value="">{t("Nije dodijeljeno")}</option>{members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
      <label className="grid gap-1 text-xs">{t("Rok tranzita")}<input className={field} type="date" disabled={hold||(readOnly&&!canUpdateTransit)||busy||!canEdit(item)} value={item.due_date?.slice(0,10)||''} onInput={e=>updateTransit(i,'due_date',e.currentTarget.value||null)} onChange={e=>updateTransit(i,'due_date',e.target.value||null)}/></label>
      {evidence(item.document_ids,ids=>updateTransit(i,'document_ids',ids),canUpdateTransit,!canEdit(item))}
    </div>)}
    {(!readOnly || canUpdateTransit) && <Button disabled={busy||hold} onClick={()=>void run(()=>api.accounting.send(company,`ops/orders/${order}/transport-flow`,{revision:draft.revision,checklist_revision:draft.checklist_revision,transport_type:draft.transport_type,variant:draft.variant,legs:draft.legs.map(({document_hashes,...leg}:Row)=>leg),transit:draft.transit},'PATCH'))}>{flow.active?t("Sačuvaj tok"):t("Primijeni transportni tok")}</Button>}

  </section>;
}

const taskStatuses: Record<string, { label: string; tone: StatusTone }> = {
  pending: { label: 'Nije započeto', tone: 'muted' },
  in_progress: { label: 'U toku', tone: 'info' },
  blocked: { label: 'Blokirano', tone: 'bad' },
  waiting_external: { label: 'Čeka odgovor', tone: 'warn' },
  completed: { label: 'Završeno', tone: 'ok' },
  not_applicable: { label: 'Nije primjenjivo', tone: 'muted' },
};

export function OperationsOverview({ rows, error, loading, members, onOpen }: {
  rows: Row[]; error: string; loading: boolean; members: Row[]; onOpen: (id: number) => void;
}) {
  const { t, taskLabel, lang } = useOpsCopy();
  const copy = documentCopy(lang);
  const results = useRef<HTMLDivElement>(null);
  const [filters, setFilters] = useState(emptyOverviewFilters);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Sarajevo' }).format(new Date());
  const options = (labels: Record<string, string>) =>
    Object.entries(labels).map(([id, label]) => ({ id, label: t(label) }));
  const phases = Array.from(new Set<string>(rows.map(row => row.item.phase).filter(Boolean)));
  const names = new Map(members.map(member => [String(member.id), member.name]));
  const search = filters.search.trim().toLowerCase();
  const task = filters.task.trim().toLowerCase();
  const action = filters.action.trim().toLowerCase();
  const { selected } = filters;
  const matches = (ids: string[], value: string) => !ids.length || ids.includes(value);
  const filtered = rows.filter(({ item, transport_type, payment, reference }) => {
    if (!matches(selected.mode, transport_type) || !matches(selected.payment, payment) ||
        !matches(selected.phase, item.phase) || !matches(selected.status, item.status) ||
        !matches(selected.owner, String(item.responsible_user_id))) return false;
    if (selected.documents.includes('missing') && (!item.required_documents?.length || item.document_ids?.length)) return false;
    const date = item.due_date?.slice(0, 10);
    const due = !date ? 'none' : date === today ? 'today' : date < today ? 'overdue' : 'future';
    if (!matches(selected.due, due)) return false;
    if (!search && !task && !action) return true;
    const stage = [item.phase, item.label, t(flowPhase(item.phase)), taskLabel(item)].join(' ').toLowerCase();
    const next = item.next_action || item.exception_reason || '';
    const nextAction = [next, t(next)].join(' ').toLowerCase();
    return (!task || stage.includes(task)) && (!action || nextAction.includes(action)) &&
      (!search || [reference, stage, nextAction].join(' ').toLowerCase().includes(search));
  });

  const columns: RecordColumn<Row>[] = [
    { key: 'reference', header: t('Nalog / transport'), render: row => <>
      <strong>{row.reference}</strong>
      <small className="block text-slate-500">{t(transportModes[row.transport_type])}</small>
    </> },
    { key: 'phase', header: t('Faza / stavka'), render: ({ item }) => <>
      {t(flowPhase(item.phase))}
      <p className="text-xs text-slate-500">{taskLabel(item)}</p>
    </> },
    { key: 'owner', header: t('Odgovorna osoba'), render: ({ item }) => names.get(String(item.responsible_user_id)) || t('Nije dodijeljeno') },
    { key: 'due', header: t('Rok'), render: ({ item }) => item.due_date?.slice(0, 10) },
    { key: 'action', header: t('Naredna radnja'), render: ({ item }) => t(item.next_action || item.exception_reason || '—') },
    { key: 'status', header: t('Status / dokumenti'), render: ({ item }) => <>
      <StatusBadge tone={taskStatuses[item.status]?.tone ?? 'muted'}>
        {t(taskStatuses[item.status]?.label || item.status)}
      </StatusBadge>
      <small className="block text-slate-500">{item.required_documents?.map(t).join(', ')}</small>
    </> },
  ];

  return (
    <section className="min-w-0 space-y-2">
      <OperationsOverviewFilters
        filters={filters}
        onChange={setFilters}
        count={filtered.length}
        onSearch={() => results.current?.focus()}
        options={{
          mode: options(transportModes).map(option => ({
            ...option, icon: transportModeIcons[option.id],
            label: option.id === 'multimodal' ? copy('Multimodalni transport', 'Multimodal transport', 'Multimodaler Transport') : option.label,
          })),
          owner: members.map(member => ({ id: String(member.id), label: member.name || member.email || String(member.id) })),
          status: Object.entries(taskStatuses).map(([id, status]) => ({ id, label: t(status.label) })),
          phase: phases.map(id => ({ id, label: t(flowPhase(id)) })),
          due: options({ today: 'Danas', overdue: 'Prekoračen rok', none: 'Bez roka' }),
          payment: options(payments),
          documents: [{ id: 'missing', label: copy('Nedostaju dokumenti', 'Missing documents', 'Fehlende Dokumente') }],
        }}
      />
      {error && <Notice tone="bad">{error}</Notice>}
      <div ref={results} tabIndex={-1} className="rounded-2xl outline-primary">
        <Card className="shadow-none" contentClassName="p-0">
          {loading ? <div className="flex justify-center p-4"><InlineLoading label={t('Učitavanje operative…')} /></div> :
            <RecordTable columns={columns} rows={filtered} minWidth="min-w-[860px]" empty={t('Nema stavki.')}
              rowKey={(row, index) => `${row.order_id}-${row.item.key}-${index}`} onRowClick={row => onOpen(row.order_id)} />}
        </Card>
      </div>
    </section>
  );
}
