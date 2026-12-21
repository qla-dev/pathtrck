import { HeaderButton } from '../ui/HeaderButton';
import {useFormRecovery,restoreFormValue} from '../../hooks/useFormRecovery';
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
import { CheckCircle2, ClipboardList, Clock3, Mail, Plus, Truck } from 'lucide-react';
import type { Language } from '../../types';
import { api } from '../../services/api';
import { Button } from '../ui/Button';
import { DataTable } from '../ui/DataTable';
import { HeaderStatCard, PageHeader } from '../ui/PageHeader';
import { OrderDocumentPicker } from './OrderDocumentPicker';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { OperationsOverview, transportModes } from './TransportFlowPanel';
import { OpsLanding, OpsStatus, type OpsEntrySection, type OpsTask } from './OpsLanding';
import { OperationalSettings } from './OperationalSettings';

type Row = Record<string, any>;
const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900';
type OpenShipment = (loadId: string, section: TransportOrderSection, target?: ShipmentOrderTarget) => void;
type OpsViewProps = { lang: Language; onOpenShipment: OpenShipment; onOpenCrm?: (company: number, id: number) => void };
export function OpsView(props:OpsViewProps) { return <OpsLanguage.Provider value={props.lang}><OpsContent {...props}/></OpsLanguage.Provider>; }
function OpsContent({lang,onOpenShipment,onOpenCrm}:OpsViewProps) {
 const {t}=useOpsCopy();
 const [opsCreating,setOpsCreating]=useState(false);
 const [companies,setCompanies]=useState<Row[]>([]),[company,setCompany]=useState(0),[context,setContext]=useState<Row|null>(null),[data,setData]=useState<Row|null>(null),[detail,setDetail]=useState<Row|null>(null),[creating,setCreating]=useState<Row|null>(null);
 const [tab,setTab]=useState('orders'),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 const [origin,setOrigin]=useState('all'),[kind,setKind]=useState('all'),[department,setDepartment]=useState('all'),[options,setOptions]=useState<Row[]>([]),[catalog,setCatalog]=useState<Record<string,string>>({}),[intakeDocs,setIntakeDocs]=useState<Row[]>([]),[uploading,setUploading]=useState(false);
 const [departmentChosen,setDepartmentChosen]=useState(false);
 const companyRef=useRef(company);companyRef.current=company;
 const [entrySection,setEntrySection]=useState<TransportOrderSection>('compliance');
 const [overviewQueue,setOverviewQueue]=useState({company:0,rows:[] as OpsTask[],loading:true,error:''});
 const [todayQueue,setTodayQueue]=useState({company:0,rows:[] as OpsTask[],loading:true,error:''});
 const [dailyRequested,setDailyRequested]=useState(false);
 const detailRequest=useRef(0);
 const [queueRefresh,setQueueRefresh]=useState(0);
  const recovery14=useFormRecovery({module:"orders",formKey:'external-intake',recordKey:'new',companyId:company||undefined,submitPaths:[`^/accounting/${company}/ops/orders$`]},{creating},recovered=>{setCreating((previous:any)=>restoreFormValue(previous,recovered.creating));},{active:!!creating,scopeReady:!!(company)});

 const allowed=context?.abilities?.includes('ops');
 const fail=(e:unknown)=>setError(e instanceof Error?e.message:String(e));
 useEffect(() => {
   let active = true;
   void api.accounting.workspaces().then(({ data: workspaces }) => {
     if (!active) return;
     setCompanies(workspaces);
     setCompany(workspaces[0]?.id || 0);
     if (!workspaces.length) setLoading(false);
   }).catch(error => { if (active) { fail(error); setLoading(false); } });
   return () => { active = false; };
 }, []);
 const load=useCallback(async(syncBookings=false)=>{if(!company)return;const ctx=(await api.accounting.get<Row>(company,'context')).data;if(companyRef.current!==company)return;if(syncBookings&&!ctx.personal&&ctx.abilities.includes('ops')&&(ctx.can_manage_permissions||ctx.abilities.includes('setup')))await api.accounting.send(company,'ops/sync-bookings',{});const overview=ctx.abilities.includes('ops')?(await api.accounting.get<Row>(company,'ops')).data:null;if(companyRef.current===company){setContext(ctx);setData(overview);}},[company]);
 useEffect(()=>{let active=true;setContext(null);setData(null);setDetail(null);setCreating(null);setOptions([]);setError('');setDepartment('all');setDepartmentChosen(false);setLoading(true);++detailRequest.current;void load(true).catch(e=>{if(active)fail(e);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[load]);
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
 useEffect(()=>{if(!creating||!company)return;let active=true;const timer=setTimeout(()=>{void api.accounting.get<Row>(company,`ops/intake-options?search=${encodeURIComponent(creating.customer_name||'')}`).then(r=>{if(active){setOptions(r.data.customers);setCatalog(r.data.operations);setIntakeDocs(old=>[...old,...(r.data.documents||[]).filter((doc:Row)=>!old.some(x=>Number(x.id)===Number(doc.id)))]);}}).catch(fail);},250);return()=>{active=false;clearTimeout(timer);};},[company,creating?.customer_name,!!creating]);
 const startIntake=()=>{setIntakeDocs([]);setError('');setCreating({intake_currency:'EUR',kind:'order',source:'manual',department:'road',title:'',customer_name:'',external_reference:'',planned_start_at:'',planned_end_at:'',operations:['booking','goods_documents','pickup','transport','delivery'],document_ids:[],cmr_document_id:null,cargo:{},route:{}});};
 const scanIntake=async()=>{if(!creating?.document_ids.length)return;const r=await api.accounting.send<Row>(company,'ops/intake-scan',{document_id:creating.document_ids[0]});const x=r.data.scan;setCreating(current=>current?{...current,title:x.title||current.title,customer_name:x.consigneeName||current.customer_name,customer_link_id:null,customer_link_type:undefined,department:x.transportType||current.department,external_reference:x.reference||current.external_reference,planned_start_at:x.pickupDate||current.planned_start_at,planned_end_at:x.deliveryDate||current.planned_end_at,cargo:{goods_type:x.goodsType||'',weight_kg:x.weightKg??'',volume_m3:x.volumeM3??'',pallets:x.pallets??''},route:{from:x.pickupCity||'',to:x.deliveryCity||''}}:current);};
 useEffect(()=>{if(!departmentChosen&&data?.departments?.length){const own=data.departments.find((mode:string)=>transportModes[mode]);if(own)setDepartment(own);}},[data?.departments,departmentChosen]);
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
 return <div className="space-y-4"><PageHeader icon={ClipboardList} title={t('Transportne operacije')} subtitle={[members.find(m=>Number(m.id)===Number(context?.user_id))?.name,companies.find(c=>c.id===company)?.name,department!=='all'?t(transportModes[department]||department):null].filter(Boolean).join(' · ')} actions={<>{companies.length>1&&<select aria-label={t('Kompanija')} className="h-9 min-w-0 max-w-56 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900" value={company} onChange={e=>setCompany(Number(e.target.value))}>{companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>}<HeaderButton variant="outline" disabled={busy||!company} onClick={()=>void run(async()=>{})}>{t('Osvježi')}</HeaderButton>{allowed&&<HeaderButton onClick={()=>setOpsCreating(true)}><Plus/>{t('Novi nalog / upit')}</HeaderButton>}{allowed&&<HeaderButton variant="outline" onClick={()=>{startIntake();setCreating((current:Row|null)=>current?{...current,source:'external'}:current);}}>{t('Eksterni nalog')}</HeaderButton>}</>}/>
 {detail&&<TransportOrderPanel section={entrySection} setSection={setEntrySection} standaloneTabs key={`${company}-${detail.order.id}`} company={company} detail={detail} members={detail.members || members} busy={busy} error={error} onBack={()=>{++detailRequest.current;setDetail(null);}} onOpenCrm={onOpenCrm} reload={()=>void refreshDetail().catch(fail)} act={(path,payload,method)=>void run(()=>act(path,payload,method))}/>}

 {error&&<Notice tone="bad">{error}</Notice>}{loading?<Notice tone="info">{t("Učitavanje operative…")}</Notice>:!allowed?(companies.length?<Notice tone="warn">{t("Nema pristupa operativi ove kompanije.")}</Notice>:null):<><nav className="flex flex-wrap gap-2">{[['orders',t('Radna tabela')],['today',t('Danas i izuzeci')],['portal',t('Portal klijenta')],['overview',t('Operativni pregled')],['settings',t('Operativne postavke')]].map(([key,label])=><Button key={key} size="sm" variant={tab===key?'primary':'outline'} aria-pressed={tab===key} onClick={()=>setTab(key)}>{t(label)}</Button>)}</nav>
 {(tab==='orders'||tab==='today')&&<OpsLanding key={company} orders={data?.orders||[]} queue={queue} user={Number(context?.user_id)} members={members}
   filters={{origin,kind,department}} onFilters={filters=>{setOrigin(filters.origin);setKind(filters.kind);if(filters.department!==department){setDepartmentChosen(true);setDepartment(filters.department);}}}
   onOpen={(id,section)=>void open(id,section).catch(fail)} daily={tab==='today'} onDaily={()=>setTab('today')} onRefresh={()=>setQueueRefresh(value=>value+1)}/>}
 {tab==='overview'&&<OperationsOverview key={company} rows={overview.rows} error={overview.error} loading={overview.loading} members={members} onOpen={id=>void open(id,'operations').catch(fail)}/>}{tab==='settings'&&<OperationalSettings key={company} company={company} canSetup={context?.abilities?.includes('setup')}/>}</>}
 <CustomerTransportOrders visible={portalVisible} onOpenShipment={onOpenShipment}/>
 {opsCreating&&<PostLoadModal isOpen lang={lang} opsCompanyId={company} onClose={()=>setOpsCreating(false)} onSaved={()=>{void load().catch(fail);}}/>}
 {creating&&<Dialog size="lg" title={t('Novi nalog / upit')} icon={Plus} closeLabel={t('Zatvori')} onClose={()=>setCreating(null)} closeDisabled={busy||uploading} footer={<Button disabled={busy||uploading||!creating.title.trim()||!creating.operations.length||(creating.source==='external'&&!creating.document_ids.length)} onClick={()=>void run(async()=>{const payload={...creating,planned_start_at:creating.planned_start_at||null,planned_end_at:creating.planned_end_at||null,cargo:Object.fromEntries(Object.entries(creating.cargo).filter(([,v])=>v!==''))};const r=await api.accounting.send<Row>(company,'ops/orders',payload);setCreating(null);await open(r.data.id,'operations');})}>{t(creating.kind==='inquiry'?'Sačuvaj upit':'Kreiraj potvrđeni nalog')}</Button>}>
 <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-2">
 {([['kind','Vrsta zapisa',[['order','Potvrđeni nalog'],['inquiry','Upit']]],['source','Izvor',[['manual','Ručni unos'],['external','Eksterni nalog']]],['department','Odjel',Object.entries(transportModes)]] as Array<[string,string,string[][]]>).map(([key,label,choices])=><label key={key} className="grid gap-1 text-sm">{t(label)}<select className={field} value={creating[key]} onChange={e=>setCreating({...creating,[key]:e.target.value})}>{choices.map(([value,text])=><option key={value} value={value}>{t(text)}</option>)}</select></label>)}
 <label className="grid gap-1 text-sm">{t('Klijent')}<input className={field} role="combobox" aria-expanded={options.length>0&&!creating.customer_link_id} aria-controls="ops-customer-options" autoComplete="off" placeholder={t('Počnite unositi ime kupca ili kompanije')} value={creating.customer_name} onChange={e=>setCreating({...creating,customer_name:e.target.value,customer_link_id:null,customer_link_type:undefined})}/>{!creating.customer_link_id&&options.length>0&&<div id="ops-customer-options" role="listbox" className="max-h-36 overflow-auto rounded-lg border border-slate-200">{options.map((x:Row)=><button key={`${x.type}-${x.id}`} type="button" role="option" aria-selected={false} className="block w-full px-3 py-2 text-left text-sm hover:bg-sky-50 dark:hover:bg-slate-800" onClick={()=>setCreating({...creating,customer_name:x.name,customer_link_type:x.type,customer_link_id:x.id})}>{x.name} · {t(({partner:'Kupci',customer:'Kupac',company:'Kompanija'} as Row)[x.type])}</button>)}</div>}</label>
 <label className="grid gap-1 text-sm">{t('Valuta ponude')}<select className={field} value={creating.intake_currency} onChange={e=>setCreating({...creating,intake_currency:e.target.value})}>{['BAM','EUR','USD','GBP','CHF'].map(c=><option key={c}>{c}</option>)}</select></label>
 {[['title','Naziv naloga / upita'],['external_reference','Eksterna referenca'],['planned_start_at','Planirani početak'],['planned_end_at','Planirani završetak']].map(([key,label])=><label key={key} className="grid gap-1 text-sm">{t(label)}<input className={field} type={key.startsWith('planned')?'date':'text'} value={creating[key]} onChange={e=>setCreating({...creating,[key]:e.target.value})}/></label>)}
 {['from','to'].map(key=><label key={key} className="grid gap-1 text-sm">{t(key==='from'?'Polazište':'Odredište')}<input className={field} value={creating.route[key]||''} onChange={e=>setCreating({...creating,route:{...creating.route,[key]:e.target.value}})}/></label>)}
 {Object.entries({goods_type:'Roba',weight_kg:'Težina (kg)',volume_m3:'Zapremina (m³)',pallets:'Broj paleta'}).map(([key,label])=><label key={key} className="grid gap-1 text-sm">{t(label)}<input className={field} type={key==='goods_type'?'text':'number'} min={0} step={key==='pallets'?1:'any'} value={creating.cargo[key]??''} onChange={e=>setCreating({...creating,cargo:{...creating.cargo,[key]:e.target.value}})}/></label>)}
 </div><OrderDocumentPicker company={company} order={0} documents={intakeDocs} value={creating.document_ids} onChange={ids=>setCreating(current=>current?{...current,document_ids:ids,cmr_document_id:ids.includes(current.cmr_document_id)?current.cmr_document_id:null}:current)} onDocuments={setIntakeDocs} onBusy={setUploading} disabled={busy}/>
 <div className="flex flex-wrap items-end gap-3"><Button size="sm" variant="outline" disabled={busy||uploading||!creating.document_ids.length} onClick={()=>void run(scanIntake)}>{t('Povuci podatke iz dokumenta')}</Button><label className="grid flex-1 gap-1 text-sm">CMR<select className={field} value={creating.cmr_document_id||''} onChange={e=>setCreating({...creating,cmr_document_id:e.target.value?Number(e.target.value):null})}><option value="">{t('Izaberi postojeći CMR')}</option>{intakeDocs.filter(doc=>creating.document_ids.includes(Number(doc.id))).map(doc=><option key={doc.id} value={doc.id}>{doc.name}</option>)}</select></label></div>
 <Notice tone="info">{t('Pregledajte izvučene podatke prije čuvanja. Upit se mora potvrditi prije početka operacija.')}</Notice>
 <fieldset className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"><legend className="px-1 text-sm font-bold">{t('Operacije koje pratite u FreightBooku')}</legend><div className="grid gap-2 sm:grid-cols-2">{Object.entries(catalog).map(([key,label])=><label key={key} className="flex gap-2 text-sm"><input type="checkbox" checked={creating.operations.includes(key)} onChange={e=>setCreating({...creating,operations:e.target.checked?[...creating.operations,key]:creating.operations.filter((x:string)=>x!==key)})}/>{t(label)}</label>)}</div></fieldset>{error&&<Notice tone="bad">{error}</Notice>}</div></Dialog>}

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
 return <section className="space-y-4">
   <div className="flex flex-wrap items-center justify-between gap-3">
     <div><h3 className="text-lg font-bold">{c('Portal klijenta','Customer portal')}</h3><p className="text-sm text-slate-500">{c('Vaše pošiljke, dokumenti i pozivi za pristup.','Your shipments, documents and access invitations.')}</p></div>
     <Button size="sm" variant="outline" disabled={portalLoading} onClick={refresh}>{t('Osvježi')}</Button>
   </div>
   {error&&<Notice tone="bad">{error}</Notice>}
 {selected && <Card title={`${selected.reference} \u00b7 ${selected.title}`} headerAction={<Button size="sm" variant="outline" onClick={() => { ++portalRequest.current; setSelected(null); setDetail(null); }}>{t('Zatvori')}</Button>} contentClassName="space-y-4">{detail ? <>
 {detail.supplier?<>{detail.timeline&&<ShipmentOperationsTab workspace={{id:0}} timeline={detail.timeline} summaryOnly lang={lang} onRefresh={async()=>setDetail((await api.transportOrders.get(selected.id)).data)} onUpdated={()=>{}}/>}<SupplyChainAccess order={Number(selected.id)}/></>:<>
 <Tabs<string> value={section} onChange={setSection} label={t('Transportni nalog')} items={[
   { value: 'overview', label: t('Status pošiljke') },
   { value: 'documents', label: t('Dokumenti i radnje') },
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
 </>:<Notice tone="info">{t('Učitavanje…')}</Notice>}</Card>}
   {!selected && <>
   <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
     {scopes.map(scope => (
       <HeaderStatCard key={scope.id} label={scope.label} icon={scope.icon}
         value={portalLoading && !rows.length ? '—' : rows.filter(scope.match).length}
         selected={portalScope === scope.id} onClick={() => setPortalScope(scope.id)} />
     ))}
   </div>
   <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
     <div className="border-b border-slate-200 p-3 dark:border-slate-800"><input type="search" className={field+' max-w-md'} aria-label={c('Pretraži pošiljke','Search shipments')} placeholder={c('Referenca, naziv ili pružalac','Reference, title or provider')} value={portalSearch} onChange={e=>setPortalSearch(e.target.value)}/></div>
     <div className="overflow-x-auto"><DataTable className="min-w-[660px] text-sm"><thead><tr>{[c('Pošiljka','Shipment'),c('Pružalac','Provider'),c('Status','Status'),c('Radnje','Actions')].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
       <tbody>{shown.map(row=><tr key={row.id||'w-'+row.workspace_id}>
         <td className="font-semibold">{row.reference}<p className="mt-1 text-xs font-normal text-slate-500">{row.title}</p></td>
         <td>{row.provider||'—'}</td>
         <td>{row.access==='invited'?<span className="text-amber-700 dark:text-amber-300">{c('Poziv na čekanju','Invitation pending')}</span>:<OpsStatus status={row.status}/>}</td>
         <td><div className="flex items-center gap-2">{row.access==='invited'?
           <Button size="sm" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{await api.transportOrders.action(row.id,'accept',{revision:row.invitation.revision});await load();}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}}}>{c('Prihvati pristup','Accept access')}</Button>:
           <><Button size="sm" variant="outline" onClick={()=>void open(row,'overview').catch(e=>setError(e.message))}>{c('Otvori pošiljku','Open shipment')}</Button>
           {row.access!=='supplier'&&<Button size="sm" variant={row.missing_customer_documents?.length?'primary':'outline'} onClick={()=>void open(row,'documents').catch(e=>setError(e.message))}>{row.missing_customer_documents?.length
             ? row.missing_customer_documents.length>1 ? c('Dostavi fakturu i pakirnu listu','Upload invoice and packing list')
               : row.missing_customer_documents[0]==='ci' ? c('Dostavi komercijalnu fakturu','Upload commercial invoice') : c('Dostavi pakirnu listu','Upload packing list')
             : c('Dokumenti i radnje','Documents and actions')}</Button>}</>}</div></td>
       </tr>)}</tbody>
     </DataTable></div>
     {!shown.length&&<p className="p-4 text-sm text-slate-500" role="status">{portalLoading?t('Učitavanje operative…'):c('Nema pošiljki za ovaj pregled.','No shipments match this view.')}</p>}
   </div>

   </>}

 </section>;
}
