import { useWorkspace } from '../workspace/useWorkspace';
import { HeaderButton } from '../ui/HeaderButton';
import { OrderIntakeDialog } from './orderIntake/OrderIntakeDialog';
import { useOrderIntake } from './orderIntake/useOrderIntake';
import { TransportOrderPanel, type TransportOrderSection, type ShipmentOrderTarget } from '../tracking/TransportOrderPanel';
import { SupplyChainAccess } from '../tracking/TransportOrderAccess';
import { Card } from '../ui/Card';
import { Tabs } from '../ui/Tabs';
import { PostLoadModal } from '../modals/PostLoadModal';
import { ShipmentMessagesTab } from '../tracking/ShipmentMessagesTab';
import { CargoReviewPanel } from './CargoReviewPanel';
import { ShipmentOperationsTab } from '../tracking/ShipmentOperationsTab';
import { DocumentUploadCard } from './LoadDocumentsPanel';
import { useCallback, useEffect, useRef, useState } from 'react';
import { OpsLanguage, useOpsCopy } from './opsCopy';
import { CheckCircle2, ClipboardList, Clock3, Eye, Files, Mail, Plus, Search, Truck } from 'lucide-react';
import type { Language } from '../../types';
import { api } from '../../services/api';
import { Button } from '../ui/Button';
import { TableActionButton } from '../ui/TableActionButton';
import { RecordTable } from '../ui/RecordTable';
import { HeaderStatCard, PageHeader } from '../ui/PageHeader';
import { Notice } from '../ui/Notice';
import { InlineLoading } from '../ui/InlineDataState';
import { OperationsOverview, transportModes } from './TransportFlowPanel';
import { OpsLanding, OpsStatus, type OpsEntrySection, type OpsTask } from './OpsLanding';

type Row = Record<string, any>;
const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900';
type OpenShipment = (loadId: string, section: TransportOrderSection, target?: ShipmentOrderTarget) => void;
type OpsViewProps = { lang: Language; onOpenShipment: OpenShipment; onOpenCrm?: (company: number, id: number) => void };
export function OpsView(props:OpsViewProps) { return <OpsLanguage.Provider value={props.lang}><OpsContent {...props}/></OpsLanguage.Provider>; }
function OpsContent({lang,onOpenShipment,onOpenCrm}:OpsViewProps) {
 const {t}=useOpsCopy();
 const [opsCreating,setOpsCreating]=useState(false);
 const { workspaceId: company, displayName } = useWorkspace();
 const [context,setContext]=useState<Row|null>(null),[data,setData]=useState<Row|null>(null),[detail,setDetail]=useState<Row|null>(null);
 const [tab,setTab]=useState('orders'),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 const [origin,setOrigin]=useState('all'),[kind,setKind]=useState('all'),[department,setDepartment]=useState('all');
 const intake = useOrderIntake(company);
 const [departmentChosen,setDepartmentChosen]=useState(false);
 const companyRef=useRef(company);companyRef.current=company;
 const [entrySection,setEntrySection]=useState<TransportOrderSection>('compliance');
 const [overviewQueue,setOverviewQueue]=useState({company:0,rows:[] as OpsTask[],loading:true,error:''});
 const [todayQueue,setTodayQueue]=useState({company:0,rows:[] as OpsTask[],loading:true,error:''});
 const [dailyRequested,setDailyRequested]=useState(false);
 const detailRequest=useRef(0);
 const [queueRefresh,setQueueRefresh]=useState(0);

 const allowed=context?.abilities?.includes('ops');
 const fail=(e:unknown)=>setError(e instanceof Error?e.message:String(e));
 const load=useCallback(async(syncBookings=false)=>{if(!company)return;const ctx=(await api.accounting.get<Row>(company,'context')).data;if(companyRef.current!==company)return;if(syncBookings&&!ctx.personal&&ctx.abilities.includes('ops')&&(ctx.can_manage_permissions||ctx.abilities.includes('setup')))await api.accounting.send(company,'ops/sync-bookings',{});const overview=ctx.abilities.includes('ops')?(await api.accounting.get<Row>(company,'ops')).data:null;if(companyRef.current===company){setContext(ctx);setData(overview);}},[company]);
 useEffect(()=>{let active=true;setContext(null);setData(null);setDetail(null);setError('');setDepartment('all');setDepartmentChosen(false);setLoading(true);++detailRequest.current;void load(true).catch(e=>{if(active)fail(e);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[load]);
 useEffect(()=>{if(tab==='today')setDailyRequested(true);},[tab]);
 useEffect(()=>{
   if(!allowed||!company||!data)return;
   let active=true;
   setOverviewQueue({company,rows:[],loading:true,error:''});
   void api.accounting.get<OpsTask[]>(company,'ops/operational-overview').then(result=>{
     if(active)setOverviewQueue({company,rows:result.data,loading:false,error:''});
   }).catch(()=>{
     if(active)setOverviewQueue({company,rows:[],loading:false,error:t('Dio rokova i radnji trenutno nije dostupan.')});
   });
   return()=>{active=false;};
 },[allowed,company,data,queueRefresh,lang]);
 useEffect(()=>{
   if(!allowed||!company||!dailyRequested||overviewQueue.company!==company||overviewQueue.loading)return;
   let active=true;
   setTodayQueue({company,rows:[],loading:true,error:''});
   void api.accounting.get<OpsTask[]>(company,'ops/today').then(result=>{
     if(active)setTodayQueue({company,rows:result.data,loading:false,error:''});
   }).catch(()=>{
     if(active)setTodayQueue({company,rows:[],loading:false,error:t('Dio rokova i radnji trenutno nije dostupan.')});
   });
   return()=>{active=false;};
 },[allowed,company,dailyRequested,overviewQueue,lang]);
 const open=async(id:number,section?:OpsEntrySection)=>{
   const request=++detailRequest.current;
   if(section)await api.transportOrders.action(id,'prepare');
   if(companyRef.current!==company||detailRequest.current!==request)return;
   const result=await api.accounting.get<Row>(company,'ops/orders/'+id);
   if(companyRef.current!==company||detailRequest.current!==request)return;
   if (section) {
     const target = section === 'operations' ? 'compliance' : section === 'overview' ? 'operations' : section;
     if (result.data.order.load_id) {
       setDetail(null);
       onOpenShipment(String(result.data.order.load_id), target, {
         company,
         orderId: id,
         onChanged: () => { void load().catch(fail); setQueueRefresh(value => value + 1); },
       });
       return;
     }
     setEntrySection(target);
   }
   setDetail(result.data);
 };
 const run=async(fn:()=>Promise<unknown>)=>{if(busy)return;setBusy(true);setError('');try{await fn();await load();}catch(e){fail(e);}finally{setBusy(false);}};
 const act=async(path:string,payload:unknown,method='POST')=>{if(!detail)return;const id=detail.order.id;await api.accounting.send(company,`ops/orders/${id}${path}`,payload,method);await open(id);};
 useEffect(() => {
   if (departmentChosen) return;
   const mode = data?.default_transport_mode;
   setDepartment(mode && transportModes[mode] ? mode : 'all');
 }, [data?.default_transport_mode, departmentChosen]);
 const members:Row[]=data?.members||[];
 const overview=overviewQueue.company===company?overviewQueue:{rows:[],loading:true,error:''};
 const daily=tab==='today'&&todayQueue.company===company?todayQueue:undefined;
 const tasks=new Map<string,OpsTask>();
 for(const task of [...overview.rows,...(daily?.rows||[])]){
   if(!['completed','not_applicable'].includes(task.item.status)){
     tasks.set([task.order_id,task.kind,task.item.key||task.item.id||tasks.size].join(':'),task);
   }
 }
 const queue={rows:[...tasks.values()],loading:overview.loading||(tab==='today'&&(!daily||daily.loading)),error:overview.error||daily?.error||''};
 const refreshDetail=async()=>{if(!detail)return;await open(detail.order.id);await load();};
 const portalVisible=(!loading&&!allowed)||tab==='portal';
 return <div className="space-y-2">
   <PageHeader
     icon={ClipboardList}
     title={t('Transportne operacije')}
     subtitle={[members.find(m => Number(m.id) === Number(context?.user_id))?.name, displayName, department !== 'all' ? t(transportModes[department] || department) : null].filter(Boolean).join(' · ')}
     actions={<>
       <HeaderButton variant="outline" disabled={busy || !company} onClick={() => void run(async () => {})}>{t('Osvježi')}</HeaderButton>
       {allowed && <HeaderButton onClick={() => setOpsCreating(true)}><Plus />{t('Novi nalog / upit')}</HeaderButton>}
       {allowed && <HeaderButton variant="outline" onClick={() => { setError(''); intake.start(); }}>{t('Eksterni nalog')}</HeaderButton>}
     </>}
     filters={!loading && allowed ? [
       { id: 'orders', label: t('Radna tabela') },
       { id: 'today', label: t('Danas i izuzeci') },
       { id: 'portal', label: t('Portal klijenta') },
       { id: 'overview', label: t('Operativni pregled') },
     ] : undefined}
     activeFilter={tab}
     onFilterChange={id => setTab(String(id))}
   />
 {detail&&<TransportOrderPanel section={entrySection} setSection={setEntrySection} standaloneTabs key={`${company}-${detail.order.id}`} company={company} detail={detail} members={detail.members || members} busy={busy} error={error} onBack={()=>{++detailRequest.current;setDetail(null);}} onOpenCrm={onOpenCrm} reload={()=>void refreshDetail().catch(fail)} act={(path,payload,method)=>void run(()=>act(path,payload,method))}/>}

 {error && <Notice tone="bad">{error}</Notice>}
 {!loading && allowed && <>
 {(tab==='orders'||tab==='today')&&<OpsLanding key={company} orders={data?.orders||[]} queue={queue} user={Number(context?.user_id)} members={members}
   filters={{origin,kind,department}} onFilters={filters=>{setOrigin(filters.origin);setKind(filters.kind);if(filters.department!==department){setDepartmentChosen(true);setDepartment(filters.department);}}}
   onOpen={(id,section)=>void open(id,section).catch(fail)} daily={tab==='today'} onDaily={()=>setTab('today')} onRefresh={()=>setQueueRefresh(value=>value+1)}/>}
 {tab==='overview'&&<OperationsOverview key={company} rows={overview.rows} error={overview.error} loading={overview.loading} members={members} onOpen={id=>void open(id,'operations').catch(fail)}/>}</>}
 <CustomerTransportOrders visible={portalVisible} onOpenShipment={onOpenShipment}/>
 {opsCreating&&<PostLoadModal isOpen lang={lang} opsCompanyId={company} onClose={()=>setOpsCreating(false)} onSaved={()=>{void load().catch(fail);}}/>}
 {intake.draft && (
   <OrderIntakeDialog form={intake} onCreated={id => void run(() => open(id, 'operations'))} />
 )}

</div>;
}
function CustomerTransportOrders({visible,onOpenShipment}:{visible:boolean;onOpenShipment:OpenShipment}){
 const {t,lang}=useOpsCopy(),bs=['bs','hr','sr'].includes(lang),c=(a:string,b:string)=>bs?a:b;
 const [rows,setRows]=useState<Row[]>([]),[selected,setSelected]=useState<Row|null>(null),[detail,setDetail]=useState<Row|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [section,setSection]=useState<string>('overview');
 const [portalLoading,setPortalLoading]=useState(true),[portalSearch,setPortalSearch]=useState(''),[portalScope,setPortalScope]=useState('all');
 const [viewerId,setViewerId]=useState<number>();
 const didLoad=useRef(false);
 const portalRequest=useRef(0);
 useEffect(()=>{if(visible&&!viewerId)void api.auth.me().then(u=>setViewerId(Number(u.id))).catch(()=>{});},[visible,viewerId]);
 const load=async(sync=false)=>{
   if(sync)await api.transportOrders.sync();
   setRows((await api.transportOrders.list()).data);
   didLoad.current=true;
 };
 const open = async (row: Row, target = 'overview') => {
   const request = ++portalRequest.current;
   setError('');
   if (row.load_id && row.access !== 'supplier') {
     setSelected(null);
     setDetail(null);
     onOpenShipment(String(row.load_id), target === 'documents' ? 'documents' : 'operations', { orderId: row.id, documentRole: row.missing_customer_documents?.[0], assigned: row.access === 'assigned', onChanged: () => { void load().catch(e => setError(e.message)); } });
     return;
   }
   setSection(target);
   setSelected(row);
   setDetail(null);
   const next = row.id ? (await api.transportOrders.get(row.id)).data : {
     order: row, timeline: (await api.shipmentWorkspaces.opsToday(Number(row.workspace_id))).data,
   };
   if (row.workspace_id && !next.supplier) next.workspace = (await api.shipmentWorkspaces.get(Number(row.workspace_id))).data;
   if (request === portalRequest.current) setDetail(next);
 };
 const refresh=()=>{setPortalLoading(true);setError('');void load(true).catch(e=>setError(e.message)).finally(()=>setPortalLoading(false));};
 useEffect(()=>{if(visible&&!didLoad.current)refresh();},[visible]);
 if(!visible)return null;
 const scopes=[
   {id:'all',icon:ClipboardList,label:c('Sve pošiljke','All shipments'),match:(_:Row)=>true},
   {id:'action',icon:Clock3,label:c('Čeka vas','Waiting on you'),match:(row:Row)=>row.missing_customer_documents?.length>0},
   {id:'invited',icon:Mail,label:c('Pozivi za pristup','Access invitations'),match:(row:Row)=>row.access==='invited'},
   {id:'active',icon:Truck,label:c('Aktivne','Active'),match:(row:Row)=>row.access!=='invited'&&!['closed','delivered','cancelled'].includes(row.status)},
   {id:'delivered',icon:CheckCircle2,label:c('Isporučene i završene','Delivered and closed'),match:(row:Row)=>row.access!=='invited'&&['closed','delivered'].includes(row.status)},
 ];
 const shown=rows.filter(scopes.find(scope=>scope.id===portalScope)!.match)
   .filter(row=>[row.reference,row.title,row.provider].join(' ').toLowerCase().includes(portalSearch.trim().toLowerCase()));
 return <section className="space-y-2">
   {error&&<Notice tone="bad">{error}</Notice>}
 {selected && <Card title={`${selected.reference} \u00b7 ${selected.title}`} headerAction={<Button size="sm" variant="outline" onClick={() => { ++portalRequest.current; setSelected(null); setDetail(null); }}>{t('Zatvori')}</Button>} contentClassName="space-y-4">{detail ? <>
 {detail.supplier?<>{detail.timeline&&<ShipmentOperationsTab workspace={{id:0}} timeline={detail.timeline} summaryOnly lang={lang} onRefresh={async()=>setDetail((await api.transportOrders.get(selected.id)).data)} onUpdated={()=>{}}/>}<SupplyChainAccess order={Number(selected.id)}/></>:<>
 <Tabs<string> value={section} onChange={setSection} label={t('Transportni nalog')} items={[
   { value: 'overview', label: t('Status pošiljke') },
   { value: 'documents', label: t('Dokumenti') },
   ...(detail.workspace ? [{ value: 'operations', label: t('Transportne obaveze i operacije') }] : []),
   ...(detail.workspace?.conversation_id ? [{ value: 'messages', label: c('Poruke','Messages') }] : []),
   ...(selected.id ? [{ value: 'participants', label: t('Učesnici') }] : []),
 ]} />
 {section==='overview'&&<>{detail.timeline&&<ShipmentOperationsTab workspace={{id:selected.workspace_id||0}} timeline={detail.timeline} onRefresh={async()=>{const next=selected.id?(await api.transportOrders.get(selected.id)).data:{timeline:(await api.shipmentWorkspaces.opsToday(Number(selected.workspace_id))).data};setDetail(current=>current?{...current,...next}:current);}} summaryOnly lang={lang} onUpdated={()=>{}}/>}<Button size="sm" onClick={()=>setSection('documents')}>{c('Otvori dokumente i radnje','Open documents and actions')}</Button></>}
 {section==='documents'&&(selected.id?<CargoReviewPanel portalOrder={Number(selected.id)} documentIntake lang={lang} initialDocumentRole={selected.missing_customer_documents?.[0]} onChange={()=>void load().catch(e=>setError(e.message))}/>:<DocumentUploadCard lang={lang} attachTo={String(selected.load_id)} onUploaded={async()=>{}}/>)}
 {section==='operations'&&detail.workspace&&<ShipmentOperationsTab workspace={detail.workspace} lang={lang} readOnly={selected.access!=='assigned'} onOpenDocuments={()=>setSection('documents')} onUpdated={workspace=>setDetail({...detail,workspace})}/>}
 {section==='participants'&&selected.id&&<SupplyChainAccess order={Number(selected.id)}/>}
 {section==='messages'&&detail.workspace?.conversation_id&&<div className="h-[60vh]"><ShipmentMessagesTab workspace={detail.workspace} lang={lang} userId={viewerId}/></div>}
 </>}
 </>:<InlineLoading label={t('Učitavanje…')} />}</Card>}
   {!selected && <>
   <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
     {scopes.map(scope => (
       <HeaderStatCard key={scope.id} label={scope.label} icon={scope.icon}
         value={portalLoading && !rows.length ? '—' : rows.filter(scope.match).length}
         selected={portalScope === scope.id} onClick={() => setPortalScope(scope.id)} />
     ))}
   </div>
   <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
     <div className="border-b border-slate-200 p-3 dark:border-slate-800"><label className="relative block max-w-md"><Search aria-hidden className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" /><input type="search" className={field+' w-full pl-9'} aria-label={c('Pretraži pošiljke','Search shipments')} placeholder={c('Referenca, naziv ili pružalac','Reference, title or provider')} value={portalSearch} onChange={e=>setPortalSearch(e.target.value)}/></label></div>
     <RecordTable
       minWidth="min-w-[660px]"
       rows={shown}
       rowKey={row => row.id || 'w-' + row.workspace_id}
       empty={portalLoading ? t('Učitavanje operative…') : c('Nema pošiljki za ovaj pregled.', 'No shipments match this view.')}
       columns={[
         { key: 'reference', header: c('Pošiljka', 'Shipment'), render: row => (
           <><strong className="font-semibold">{row.reference}</strong><p className="mt-1 text-xs text-slate-500">{row.title}</p></>
         ) },
         { key: 'provider', header: c('Pružalac', 'Provider') },
         { key: 'status', header: c('Status', 'Status'), render: row => row.access === 'invited'
           ? <span className="text-amber-700 dark:text-amber-300">{c('Poziv na čekanju', 'Invitation pending')}</span>
           : <OpsStatus status={row.status} /> },
         { key: 'actions', header: c('Radnje', 'Actions'), align: 'right', render: row => {
           if (row.access === 'invited') {
             return <TableActionButton icon={CheckCircle2} label={c('Prihvati pristup', 'Accept access')} disabled={busy}
               onClick={async () => {
                 setBusy(true);
                 setError('');
                 try {
                   await api.transportOrders.action(row.id, 'accept', { revision: row.invitation.revision });
                   await load();
                 } catch (e) {
                   setError(e instanceof Error ? e.message : String(e));
                 } finally {
                   setBusy(false);
                 }
               }} />;
           }
           const missing = row.missing_customer_documents;
           const documentLabel = !missing?.length ? t('Dokumenti')
             : missing.length > 1 ? c('Dostavi fakturu i pakirnu listu', 'Upload invoice and packing list')
             : missing[0] === 'ci' ? c('Dostavi komercijalnu fakturu', 'Upload commercial invoice')
             : c('Dostavi pakirnu listu', 'Upload packing list');
           return (
             <div className="flex items-center justify-end gap-2">
               <TableActionButton icon={Eye} label={c('Otvori pošiljku', 'Open shipment')}
                 onClick={() => void open(row, 'overview').catch(e => setError(e.message))} />
               {row.access !== 'supplier' && (
                 <TableActionButton icon={Files} label={documentLabel} className={missing?.length ? 'text-primary' : undefined}
                   onClick={() => void open(row, 'documents').catch(e => setError(e.message))} />
               )}
             </div>
           );
         } },
       ]}
     />
   </div>

   </>}

 </section>;
}
