import {useFormRecovery,restoreFormValue} from '../../hooks/useFormRecovery';
import { IntakeShipmentSummary } from './IntakeShipmentSummary';
import { PostLoadModal } from '../modals/PostLoadModal';
import { ShipmentMessagesTab } from '../tracking/ShipmentMessagesTab';
import { CargoReviewPanel } from './CargoReviewPanel';
import { ShipmentOperationsTab } from '../tracking/ShipmentOperationsTab';
import { DocumentUploadCard } from './LoadDocumentsPanel';
import { useCallback, useEffect, useRef, useState } from 'react';
import { OpsLanguage, useOpsCopy } from './opsCopy';
import { ClipboardList, Plus } from 'lucide-react';
import type { Language } from '../../types';
import { api } from '../../services/api';
import { Button } from '../ui/Button';
import { DataTable } from '../ui/DataTable';
import { PageHeader } from '../ui/PageHeader';
import { OrderDocumentPicker } from './OrderDocumentPicker';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { OperationalCompliancePanel } from './OperationalCompliancePanel';
import { OperationsOverview, SettlementSummary, TransportFlowPanel, transportModes } from './TransportFlowPanel';
import { OpsLanding, OpsStatus, type OpsEntrySection, type OpsTask } from './OpsLanding';
import { OperationalSettings } from './OperationalSettings';

type Row = Record<string, any>;
const field = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900';
type OpsViewProps={lang:Language;initialWorkspaceId?:number|null;initialSection?:"overview"|"documents"|"operations";onOpenShipment?:(loadId:string)=>void;onOpenCrm?:(company:number,id:number)=>void};
export function OpsView(props:OpsViewProps) { return <OpsLanguage.Provider value={props.lang}><OpsContent {...props}/></OpsLanguage.Provider>; }
function OpsContent({lang,initialWorkspaceId,initialSection,onOpenShipment,onOpenCrm}:OpsViewProps) {
 const {t}=useOpsCopy();
 const [opsCreating,setOpsCreating]=useState(false);
 const [companies,setCompanies]=useState<Row[]>([]),[company,setCompany]=useState(0),[context,setContext]=useState<Row|null>(null),[data,setData]=useState<Row|null>(null),[detail,setDetail]=useState<Row|null>(null),[creating,setCreating]=useState<Row|null>(null);
 const [tab,setTab]=useState('orders'),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 const [origin,setOrigin]=useState('all'),[kind,setKind]=useState('all'),[department,setDepartment]=useState('all'),[options,setOptions]=useState<Row[]>([]),[catalog,setCatalog]=useState<Record<string,string>>({}),[intakeDocs,setIntakeDocs]=useState<Row[]>([]),[uploading,setUploading]=useState(false);
 const [handledWorkspace,setHandledWorkspace]=useState<number|null>(null),[departmentChosen,setDepartmentChosen]=useState(false);
 const companyRef=useRef(company);companyRef.current=company;
 const [entrySection,setEntrySection]=useState<OpsEntrySection>();
 const [overviewQueue,setOverviewQueue]=useState({company:0,rows:[] as OpsTask[],loading:true,error:''});
 const [todayQueue,setTodayQueue]=useState({company:0,rows:[] as OpsTask[],loading:true,error:''});
 const [dailyRequested,setDailyRequested]=useState(false);
 const detailRequest=useRef(0);
 const [queueRefresh,setQueueRefresh]=useState(0);
  const recovery14=useFormRecovery({module:"orders",formKey:'external-intake',recordKey:'new',companyId:company||undefined,submitPaths:[`^/accounting/${company}/ops/orders$`]},{creating},recovered=>{setCreating((previous:any)=>restoreFormValue(previous,recovered.creating));},{active:!!creating,scopeReady:!!(company)});

 const allowed=context?.abilities?.includes('ops');
 const fail=(e:unknown)=>setError(e instanceof Error?e.message:String(e));
 useEffect(()=>{let active=true;void api.accounting.workspaces().then(async r=>{if(active){setCompanies(r.data);let selected=r.data[0]?.id||0;if(initialWorkspaceId&&r.data.length){try{const w=(await api.shipmentWorkspaces.get(initialWorkspaceId)).data;const candidate=Number(w.provider_company_id);if(r.data.some(c=>Number(c.id)===candidate))selected=candidate;}catch{}}if(active){setCompany(selected);if(!r.data.length)setLoading(false);}}}).catch(e=>{if(active){fail(e);setLoading(false);}});return()=>{active=false;};},[]);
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
   if(section)setEntrySection(section);
   setDetail(result.data);
 };
 const run=async(fn:()=>Promise<unknown>)=>{if(busy)return;setBusy(true);setError('');try{await fn();await load();}catch(e){fail(e);}finally{setBusy(false);}};
 const act=async(path:string,payload:unknown,method='POST')=>{if(!detail)return;const id=detail.order.id;await api.accounting.send(company,`ops/orders/${id}${path}`,payload,method);await open(id);};
 useEffect(()=>{if(!creating||!company)return;let active=true;const timer=setTimeout(()=>{void api.accounting.get<Row>(company,`ops/intake-options?search=${encodeURIComponent(creating.customer_name||'')}`).then(r=>{if(active){setOptions(r.data.customers);setCatalog(r.data.operations);setIntakeDocs(old=>[...old,...(r.data.documents||[]).filter((doc:Row)=>!old.some(x=>Number(x.id)===Number(doc.id)))]);}}).catch(fail);},250);return()=>{active=false;clearTimeout(timer);};},[company,creating?.customer_name,!!creating]);
 const startIntake=()=>{setIntakeDocs([]);setError('');setCreating({intake_currency:'EUR',kind:'order',source:'manual',department:'road',title:'',customer_name:'',external_reference:'',planned_start_at:'',planned_end_at:'',operations:['booking','goods_documents','pickup','transport','delivery'],document_ids:[],cmr_document_id:null,cargo:{},route:{}});};
 const scanIntake=async()=>{if(!creating?.document_ids.length)return;const r=await api.accounting.send<Row>(company,'ops/intake-scan',{document_id:creating.document_ids[0]});const x=r.data.scan;setCreating(current=>current?{...current,title:x.title||current.title,customer_name:x.consigneeName||current.customer_name,customer_link_id:null,customer_link_type:undefined,department:x.transportType||current.department,external_reference:x.reference||current.external_reference,planned_start_at:x.pickupDate||current.planned_start_at,planned_end_at:x.deliveryDate||current.planned_end_at,cargo:{goods_type:x.goodsType||'',weight_kg:x.weightKg??'',volume_m3:x.volumeM3??'',pallets:x.pallets??''},route:{from:x.pickupCity||'',to:x.deliveryCity||''}}:current);};
 useEffect(()=>{if(!departmentChosen&&data?.departments?.length){const own=data.departments.find((mode:string)=>transportModes[mode]);if(own)setDepartment(own);}},[data?.departments,departmentChosen]);
 useEffect(()=>{if(!initialWorkspaceId||handledWorkspace===initialWorkspaceId||!data)return;const source=data.orders?.find((row:Row)=>Number(row.workspace_id)===initialWorkspaceId);setHandledWorkspace(initialWorkspaceId);if(source)void open(source.id,initialSection||'operations').catch(fail);else setTab('portal');},[data,initialWorkspaceId,handledWorkspace]);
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
 return <div className="space-y-4"><PageHeader icon={ClipboardList} title={t('Transportne operacije')} subtitle={[members.find(m=>Number(m.id)===Number(context?.user_id))?.name,companies.find(c=>c.id===company)?.name,department!=='all'?t(transportModes[department]||department):null].filter(Boolean).join(' · ')} actions={<div className="flex flex-wrap gap-2">{companies.length>1&&<select aria-label={t('Kompanija')} className={field} value={company} onChange={e=>setCompany(Number(e.target.value))}>{companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>}<Button variant="outline" disabled={busy||!company} onClick={()=>void run(async()=>{})}>{t('Osvježi')}</Button>{allowed&&<Button onClick={()=>setOpsCreating(true)}><Plus className="mr-1 h-4 w-4"/>{t('Novi nalog / upit')}</Button>}{allowed&&<Button variant="outline" onClick={()=>{startIntake();setCreating((current:Row|null)=>current?{...current,source:'external'}:current);}}>{t('Eksterni nalog')}</Button>}</div>}/>

 {error&&<Notice tone="bad">{error}</Notice>}{loading?<Notice tone="info">{t("Učitavanje operative…")}</Notice>:!allowed?(companies.length?<Notice tone="warn">{t("Nema pristupa operativi ove kompanije.")}</Notice>:null):<><nav className="flex flex-wrap gap-2">{[['orders',t('Radna tabela')],['today',t('Danas i izuzeci')],['portal',t('Portal klijenta')],['overview',t('Operativni pregled')],['settings',t('Operativne postavke')]].map(([key,label])=><Button key={key} size="sm" variant={tab===key?'primary':'outline'} aria-pressed={tab===key} onClick={()=>setTab(key)}>{t(label)}</Button>)}</nav>
 {(tab==='orders'||tab==='today')&&<OpsLanding key={company} orders={data?.orders||[]} queue={queue} user={Number(context?.user_id)} members={members}
   filters={{origin,kind,department}} onFilters={filters=>{setOrigin(filters.origin);setKind(filters.kind);if(filters.department!==department){setDepartmentChosen(true);setDepartment(filters.department);}}}
   onOpen={(id,section)=>void open(id,section).catch(fail)} daily={tab==='today'} onDaily={()=>setTab('today')} onRefresh={()=>setQueueRefresh(value=>value+1)}/>}
 {tab==='overview'&&<OperationsOverview key={company} rows={overview.rows} error={overview.error} loading={overview.loading} members={members} onOpen={id=>void open(id,'operations').catch(fail)}/>}{tab==='settings'&&<OperationalSettings key={company} company={company} canSetup={context?.abilities?.includes('setup')}/>}</>}
 <CustomerTransportOrders visible={portalVisible} initialSection={initialSection} initialWorkspaceId={(!loading&&!allowed)||tab==='portal'?initialWorkspaceId:undefined} onOpenShipment={onOpenShipment}/>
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

 {detail&&<OpsDetail initialSection={entrySection} key={`${company}-${detail.order.id}`} company={company} detail={detail} members={members} busy={busy} error={error} onClose={()=>{++detailRequest.current;setEntrySection(undefined);setDetail(null);}} onOpenShipment={onOpenShipment} onOpenCrm={onOpenCrm} reload={()=>void refreshDetail().catch(fail)} act={(path,payload,method)=>void run(()=>act(path,payload,method))}/>}</div>;
}
function OpsDetail({initialSection,company,detail,members,busy,error,onClose,reload,act,onOpenShipment,onOpenCrm}:{initialSection?:OpsEntrySection;company:number;detail:Row;members:Row[];busy:boolean;error:string;onClose:()=>void;reload:()=>void;act:(path:string,payload:unknown,method?:string)=>void;onOpenShipment?:(id:string)=>void;onOpenCrm?:(company:number,id:number)=>void}) {
 const {t,lang}=useOpsCopy();
 const o=detail.order,inquiry=o.intake?.kind==='inquiry',editable=!['closed','cancelled'].includes(o.status);
 const [section,setSection]=useState(initialSection==='operations'||!initialSection?'compliance':initialSection),[event,setEvent]=useState<Row>({event_type:'note',note:''}),[reason,setReason]=useState(''),[documentError,setDocumentError]=useState('');
 const [schedule,setSchedule]=useState<Row>({planned_start_at:o.planned_start_at?.slice(0,10)||'',planned_end_at:o.planned_end_at?.slice(0,10)||''});
  const recovery15=useFormRecovery({module:"orders",formKey:'order-actions',recordKey:String(detail.order.id),companyId:company||undefined,submitPaths:[`^/accounting/${company}/ops/orders/${detail.order.id}/(?:events|reopen)?$`]},{event,reason,schedule},recovered=>{setEvent((previous:any)=>restoreFormValue(previous,recovered.event));setReason((previous:any)=>restoreFormValue(previous,recovered.reason));setSchedule((previous:any)=>restoreFormValue(previous,recovered.schedule));},{active:true,scopeReady:!!(company)});

 return <Dialog size="xl" title={`${o.reference} · ${o.title}`} subtitle={`${o.customer_name||'—'}${detail.workspace?` · ${t('Pošiljka')} ${detail.workspace.reference}`:''}`} icon={ClipboardList} closeLabel={t("Zatvori")} onClose={onClose} closeDisabled={busy} footer={editable&&!inquiry?<><Button size="sm" variant="outline" disabled={busy} onClick={reload}>{t("Osvježi status")}</Button><Button disabled={busy||!detail.settlement.can_finish} onClick={()=>act('/close',{})}>{t("Završi nalog")}</Button></>:undefined}><div className="space-y-4">{error&&<Notice tone="bad">{error}</Notice>}
 {o.status==='closed'&&<div className="space-y-2 rounded-xl border border-amber-300 p-3"><p className="text-sm">{t("Za ispravku dokaza ili dodatnu uslugu ponovo otvorite nalog uz razlog. Ranije potvrde ostaju u historiji.")}</p><label className="grid gap-1 text-sm">{t("Razlog ponovnog otvaranja")}<input className={field} value={reason} onChange={e=>setReason(e.target.value)}/></label><Button variant="outline" disabled={busy||reason.trim().length<5} onClick={()=>act('/reopen',{revision:o.revision,reason})}>{t("Ponovo otvori za pregled")}</Button></div>}
 <div className="flex flex-wrap gap-2">{o.load_id&&onOpenShipment&&<Button size="sm" variant="outline" onClick={()=>{onClose();onOpenShipment(String(o.load_id));}}>{t('Otvori booking / pošiljku')}</Button>}{o.crm_document_id&&onOpenCrm&&<Button size="sm" variant="outline" onClick={()=>{onClose();onOpenCrm(company,Number(o.crm_document_id));}}>{t('Otvori izvornu CRM ponudu')}</Button>}{detail.source_links?.accepted_offer_id&&<span className="self-center text-xs text-slate-500">{t('Prihvaćena ponuda')} #{detail.source_links.accepted_offer_id}</span>}</div>
 {section!=='flow'&&<SettlementSummary state={detail.settlement}/>}
 {!o.workspace_id&&<CustomerOrderAccess company={company} order={o} onChange={reload}/>}
 <nav className="flex flex-wrap gap-2">{[['overview',t('Status pošiljke')],['documents',t('Dokumenti i radnje')],['compliance',t('Transportne obaveze i operacije')],['participants',t('Učesnici')],['flow',t("Dionice i posebne usluge")],['events',t("Historija i raspored")]].map(([key,label])=><Button key={key} size="sm" variant={section===key?'primary':'outline'} onClick={()=>setSection(key)}>{t(label)}</Button>)}</nav>
 {section==='participants'&&<SupplyChainAccess order={o.id}/>}
 {documentError&&<Notice tone="bad">{documentError}</Notice>}{inquiry&&<Notice tone="info">{t('Ovo je upit. Potvrdite nalog prije početka operacija.')} <Button size="sm" disabled={busy} onClick={()=>act('/confirm',{revision:o.revision})}>{t('Potvrdi transportni nalog')}</Button></Notice>}
 {o.intake&&<section className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700"><p>{t('Izvor')}: {t(({marketplace:'Berza tereta',external:'Eksterni nalog',manual:'Ručni unos'} as Row)[o.intake.source])} · {t(transportModes[o.intake.department]||detail.flow.transport_type)}</p>{o.intake.external_reference&&<p>{t('Eksterna referenca')}: {o.intake.external_reference}</p>}{o.intake.route&&<p>{o.intake.route.from} → {o.intake.route.to}</p>}{o.intake.cargo&&<p>{o.intake.cargo.goods_type} · {o.intake.cargo.weight_kg||'—'} kg · {o.intake.cargo.volume_m3||'—'} m³</p>}{o.intake.form_data&&<IntakeShipmentSummary value={o.intake.form_data}/>}{detail.documents.map((doc:Row)=><p key={doc.id}>{doc.role==='cmr'?'CMR · ':''}<button type="button" className="text-sky-700 underline dark:text-sky-300" onClick={()=>void api.transportOrders.document(o.id,doc.id,doc.name).catch(e=>setDocumentError(e instanceof Error?e.message:String(e)))}>{doc.name}</button></p>)}</section>}
 {section==='overview'&&(o.workspace_id?<ShipmentOperationsTab workspace={{id:o.workspace_id}} summaryOnly lang={lang} onUpdated={()=>{}}/>:<Notice tone="info">{<OpsStatus status={o.status}/>}</Notice>)}{section==='documents'&&<CargoReviewPanel company={company} order={o.id} documentIntake onChange={reload}/>}
 {section==='flow'&&!inquiry&&<TransportFlowPanel company={company} order={o.id} flow={detail.flow} settlement={detail.settlement} members={members} readOnly={!editable||inquiry} canUpdateTransit={o.status==='closed'} onChange={reload}/>}{section==='compliance'&&<OperationalCompliancePanel compact documentsInWorkspace onOpenDocuments={()=>setSection('documents')} company={company} order={o.id} members={members} readOnly={!editable||inquiry} onChange={reload}/>}
 {section==='events'&&<section className="space-y-4"><h3 className="font-bold">{t("Operativni događaji")}</h3>{detail.events.map((e:Row)=><p className="border-b border-slate-200 py-2 text-sm" key={e.id}>{e.occurred_at} · {({booked:'Booking',dispatched:t("Organizovano"),loaded:t("Preuzeto"),border:t("Granica"),customs_cleared:t("Carinski pušteno"),delivered:t("Isporučeno"),pod:'POD',damage:t("Šteta"),note:t("Napomena")} as Record<string,string>)[e.event_type]||e.event_type} · {e.note}</p>)}{editable&&!inquiry&&<><label className="grid gap-1 text-sm">{t("Događaj")}<select className={field} value={event.event_type} onChange={e=>setEvent({...event,event_type:e.target.value})}>{[['dispatched',t("Organizovano")],['loaded',t("Preuzeto")],['border',t("Granica")],['customs_cleared',t("Carinsko puštanje")],['delivered',t("Isporučeno")],['pod','POD'],['damage',t("Šteta")],['note',t("Napomena")]].map(([k,v])=><option key={k} value={k}>{t(v)}</option>)}</select></label><label className="grid gap-1 text-sm">{t("Napomena")}<input className={field} value={event.note} onChange={e=>setEvent({...event,note:e.target.value})}/></label><Button disabled={busy} onClick={()=>act('/events',event)}>{t("Sačuvaj događaj")}</Button><div className="grid gap-3 sm:grid-cols-2">{[['planned_start_at',t("Planirani početak")],['planned_end_at',t("Planirani završetak")]].map(([k,label])=><label key={k} className="grid gap-1 text-sm">{t(label)}<input className={field} type="date" value={schedule[k]} onInput={e=>setSchedule({...schedule,[k]:e.currentTarget.value})} onChange={e=>setSchedule({...schedule,[k]:e.target.value})}/></label>)}</div><Button disabled={busy} onClick={()=>act('',{planned_start_at:schedule.planned_start_at||null,planned_end_at:schedule.planned_end_at||null},'PATCH')}>{t("Sačuvaj raspored")}</Button></>}</section>}</div></Dialog>;
}

function CustomerTransportOrders({visible,initialWorkspaceId,initialSection,onOpenShipment}:{visible:boolean;initialWorkspaceId?:number|null;initialSection?:"overview"|"documents"|"operations";onOpenShipment?:(loadId:string)=>void}){
 const {t,lang}=useOpsCopy(),bs=['bs','hr','sr'].includes(lang),c=(a:string,b:string)=>bs?a:b;
 const [rows,setRows]=useState<Row[]>([]),[selected,setSelected]=useState<Row|null>(null),[detail,setDetail]=useState<Row|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[handled,setHandled]=useState<number|null>(null);
 const [section,setSection]=useState<string>(initialSection||'overview');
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
 const open=async(row:Row,target?:string)=>{const request=++portalRequest.current;if(target)setSection(target);else if(selected?.id!==row.id||selected?.workspace_id!==row.workspace_id)setSection(Number(row.workspace_id)===initialWorkspaceId?(initialSection||'overview'):'overview');setSelected(row);setError('');setDetail(null);const next=row.id?(await api.transportOrders.get(row.id)).data:{order:row,timeline:(await api.shipmentWorkspaces.opsToday(Number(row.workspace_id))).data};if(row.workspace_id&&!next.supplier)next.workspace=(await api.shipmentWorkspaces.get(Number(row.workspace_id))).data;if(request===portalRequest.current)setDetail(next);};
 const refresh=()=>{setPortalLoading(true);setError('');void load(true).catch(e=>setError(e.message)).finally(()=>setPortalLoading(false));};
 useEffect(()=>{if(visible&&!didLoad.current)refresh();},[visible]);
 useEffect(()=>{if(initialWorkspaceId&&handled!==initialWorkspaceId){const row=rows.find(x=>Number(x.workspace_id)===initialWorkspaceId&&x.access!=='invited');if(row){setHandled(initialWorkspaceId);void open(row).catch(e=>setError(e.message));}}},[rows,initialWorkspaceId,handled]);
 if(!visible)return null;
 const scopes=[
   {id:'all',label:c('Sve pošiljke','All shipments'),match:(_:Row)=>true},
   {id:'action',label:c('Čeka vas','Waiting on you'),match:(row:Row)=>row.missing_customer_documents?.length>0},
   {id:'invited',label:c('Pozivi za pristup','Access invitations'),match:(row:Row)=>row.access==='invited'},
   {id:'active',label:c('Aktivne','Active'),match:(row:Row)=>row.access!=='invited'&&!['closed','delivered','cancelled'].includes(row.status)},
   {id:'delivered',label:c('Isporučene i završene','Delivered and closed'),match:(row:Row)=>row.access!=='invited'&&['closed','delivered'].includes(row.status)},
 ];
 const shown=rows.filter(scopes.find(scope=>scope.id===portalScope)!.match)
   .filter(row=>[row.reference,row.title,row.provider].join(' ').toLowerCase().includes(portalSearch.trim().toLowerCase()));
 return <section className="space-y-4">
   <div className="flex flex-wrap items-center justify-between gap-3">
     <div><h3 className="text-lg font-bold">{c('Portal klijenta','Customer portal')}</h3><p className="text-sm text-slate-500">{c('Vaše pošiljke, dokumenti i pozivi za pristup.','Your shipments, documents and access invitations.')}</p></div>
     <Button size="sm" variant="outline" disabled={portalLoading} onClick={refresh}>{t('Osvježi')}</Button>
   </div>
   {error&&<Notice tone="bad">{error}</Notice>}
   <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{scopes.map(scope=>
     <button type="button" key={scope.id} aria-pressed={portalScope===scope.id} onClick={()=>setPortalScope(scope.id)}
       className={'rounded-xl border border-slate-200 bg-white p-4 text-left hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 '+(portalScope===scope.id?'ring-2 ring-inset ring-sky-500':'')}>
       <span className="block text-2xl font-bold">{portalLoading&&!rows.length?'—':rows.filter(scope.match).length}</span><span className="text-sm text-slate-600 dark:text-slate-300">{scope.label}</span>
     </button>)}</div>
   <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
     <div className="border-b border-slate-200 p-3 dark:border-slate-800"><input type="search" className={field+' max-w-md'} aria-label={c('Pretraži pošiljke','Search shipments')} placeholder={c('Referenca, naziv ili pružalac','Reference, title or provider')} value={portalSearch} onChange={e=>setPortalSearch(e.target.value)}/></div>
     <div className="overflow-x-auto"><DataTable className="min-w-[660px] text-sm"><thead><tr>{[c('Pošiljka','Shipment'),c('Pružalac','Provider'),c('Status','Status'),c('Radnje','Actions')].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
       <tbody>{shown.map(row=><tr key={row.id||'w-'+row.workspace_id}>
         <td className="font-semibold">{row.reference}<p className="mt-1 text-xs font-normal text-slate-500">{row.title}</p></td>
         <td>{row.provider||'—'}</td>
         <td>{row.access==='invited'?<span className="text-amber-700 dark:text-amber-300">{c('Poziv na čekanju','Invitation pending')}</span>:<OpsStatus status={row.status}/>}</td>
         <td><div className="flex flex-wrap gap-2">{row.access==='invited'?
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
 {selected&&<Dialog size="xl" title={`${selected.reference} · ${selected.title}`} onClose={()=>{++portalRequest.current;setSelected(null);setDetail(null);}} closeLabel={t('Zatvori')}><div className="space-y-4">{detail?<>
 {!detail.supplier&&selected.load_id&&onOpenShipment&&<Button size="sm" variant="outline" onClick={()=>{setSelected(null);onOpenShipment(String(selected.load_id));}}>{c('Otvori live tracking','Open live tracking')}</Button>}
 {detail.supplier?<>{detail.timeline&&<ShipmentOperationsTab workspace={{id:0}} timeline={detail.timeline} summaryOnly lang={lang} onRefresh={async()=>setDetail((await api.transportOrders.get(selected.id)).data)} onUpdated={()=>{}}/>}<SupplyChainAccess order={Number(selected.id)}/></>:<>
 <nav className="flex flex-wrap gap-2" aria-label={c('Transportni nalog','Transport order')}>{[
 ['overview',c('Status pošiljke','Shipment status')],['documents',c('Dokumenti i radnje','Documents and actions')],
 ...(detail.workspace?[['operations',c('Transportne obaveze i operacije','Transport responsibilities and operations')]]:[]),
 ...(detail.workspace?.conversation_id?[['messages',c('Poruke','Messages')]]:[]),
 ...(selected.id?[['participants',c('Učesnici','Participants')]]:[])
 ].map(([key,label])=><Button key={key} size="sm" variant={section===key?'primary':'outline'} onClick={()=>setSection(key)}>{label}</Button>)}</nav>
 {section==='overview'&&<>{detail.timeline&&<ShipmentOperationsTab workspace={{id:selected.workspace_id||0}} timeline={detail.timeline} onRefresh={async()=>{const next=selected.id?(await api.transportOrders.get(selected.id)).data:{timeline:(await api.shipmentWorkspaces.opsToday(Number(selected.workspace_id))).data};setDetail(current=>current?{...current,...next}:current);}} summaryOnly lang={lang} onUpdated={()=>{}}/>}<Button size="sm" onClick={()=>setSection('documents')}>{c('Otvori dokumente i radnje','Open documents and actions')}</Button></>}
 {section==='documents'&&(selected.id?<CargoReviewPanel portalOrder={Number(selected.id)} documentIntake lang={lang} initialDocumentRole={selected.missing_customer_documents?.[0]} onChange={()=>void load().catch(e=>setError(e.message))}/>:<DocumentUploadCard lang={lang} attachTo={String(selected.load_id)} onUploaded={async()=>{}}/>)}
 {section==='operations'&&detail.workspace&&<ShipmentOperationsTab workspace={detail.workspace} lang={lang} readOnly={selected.access!=='assigned'} onOpenDocuments={()=>setSection('documents')} onUpdated={workspace=>setDetail({...detail,workspace})}/>}
 {section==='participants'&&selected.id&&<SupplyChainAccess order={Number(selected.id)}/>}
 {section==='messages'&&detail.workspace?.conversation_id&&<div className="h-[60vh]"><ShipmentMessagesTab workspace={detail.workspace} lang={lang} userId={viewerId}/></div>}
 </>}
 </>:<Notice tone="info">{t('Učitavanje…')}</Notice>}</div></Dialog>}

 </section>;
}

function CustomerOrderAccess({company,order,onChange}:{company:number;order:Row;onChange:()=>void}){
 const {lang}=useOpsCopy(),bs=['bs','hr','sr'].includes(lang),c=(a:string,b:string)=>bs?a:b;
 const [participants,setParticipants]=useState<Row[]>([]),[search,setSearch]=useState(''),[options,setOptions]=useState<Row[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const load=()=>api.transportOrders.participants(order.id).then(r=>setParticipants(r.data));
 useEffect(()=>{void load().catch(()=>{});},[order.id]);
 useEffect(()=>{if(search.trim().length<2){setOptions([]);return;}const timer=setTimeout(()=>{void api.accounting.get<Row>(company,`ops/intake-options?search=${encodeURIComponent(search)}`).then(r=>setOptions(r.data.customers)).catch(e=>setError(e.message));},250);return()=>clearTimeout(timer);},[search,company]);
 const run=async(action:string,body:Row={})=>{setBusy(true);setError('');try{await api.transportOrders.action(order.id,action,body);await load();setSearch('');onChange();}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const current=participants.find(x=>['active','invited'].includes(x.status));
 return <details className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700"><summary className="cursor-pointer font-semibold">{c('Pristup kupca nalogu','Customer access to this order')}</summary><p className="my-2 text-slate-500">{c('Kupac se ne pridružuje timu vaše firme. Pristup važi samo za ovaj nalog.','The customer does not join your team. Access applies to this order only.')}</p>{error&&<Notice tone="bad">{error}</Notice>}{current?<div className="flex flex-wrap items-center gap-3"><p>{current.status==='active'?c('Pristup prihvaćen','Access accepted'):c('Poziv čeka prihvatanje','Invitation awaiting acceptance')}</p><Button size="sm" variant="outline" disabled={busy} onClick={()=>void run('revoke',{revision:current.revision})}>{c('Opozovi pristup','Revoke access')}</Button></div>:<div className="space-y-2"><p>{c('Povezani kupac','Linked customer')}: {order.customer_name||'—'}</p><input className={field} value={search} placeholder={c('Pretraži postojećeg kupca ili firmu','Search existing customers or companies')} onChange={e=>setSearch(e.target.value)}/>{options.map(x=><button type="button" key={`${x.type}-${x.id}`} className="block w-full rounded-lg border border-slate-200 p-2 text-left" disabled={busy} onClick={()=>void run('link-customer',{type:x.type,id:x.id})}>{x.name}</button>)}<Button size="sm" disabled={busy||!order.intake?.customer_link} onClick={()=>void run('invite')}>{c('Pozovi kupca na ovaj nalog','Invite customer to this order')}</Button></div>}</details>;
}

/** Existing order portal, document picker and Dialog; no second shipment system. */
function SupplyChainAccess({order}:{order:number}){
 const {lang}=useOpsCopy(),bs=['bs','hr','sr'].includes(lang),c=(a:string,b:string)=>bs?a:b;
 const [data,setData]=useState<Row|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[draft,setDraft]=useState<Row>({company:'',name:'',email:'',phone:'',role:'exporter',required_documents:['ci','pl'],due_date:'',request_note:''}),[updates,setUpdates]=useState<Record<string,Row>>({}),[roles,setRoles]=useState<Record<string,string>>({});
  const recovery16=useFormRecovery({module:"orders",formKey:"SupplyChainAccess",recordKey:String(order),submitPaths:[`^/transport-orders/${order}/supply-chain$`]},{draft,updates},recovered=>{setDraft((previous:any)=>restoreFormValue(previous,recovered.draft));setUpdates((previous:any)=>restoreFormValue(previous,recovered.updates));},{active:true,scopeReady:true});

 const request=(body?:Row)=>body?api.transportOrders.action(order,'supply-chain',body):api.transportOrders.supplyChain(order);
 const load=async()=>{setData((await request()).data);};
 useEffect(()=>{void load().catch(e=>setError(e.message));},[order]);
 const run=async(body:Row)=>{setBusy(true);setError('');try{setData((await request(body)).data);if(body.action==='invite')setDraft({...draft,company:'',name:'',email:'',phone:''});}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const names:Row={ci:'Commercial invoice (CI)',pl:'Packing list (PL)',cmr:'CMR',other:c('Dodatna dokumentacija','Additional documentation')};
 if(!data)return error?<Notice tone="bad">{error}</Notice>:null;
 return <details open={!data.can_manage} className="space-y-3 rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-700"><summary className="cursor-pointer font-bold">{c('Učesnici pošiljke i zahtjevi za dokumente','Shipment contacts and document requests')}</summary><p className="text-xs text-slate-500">{c('Pristup važi samo za ovaj nalog. Dobavljač ne vidi cijenu transporta ili interne operacije.','Access applies to this order only. Suppliers cannot see the transport price or internal operations.')}</p>{error&&<Notice tone="bad">{error}</Notice>}
 {data.can_manage&&<div className="space-y-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-900"><div className="grid gap-3 sm:grid-cols-2">{[['company',c('Firma dobavljača / izvoznika','Supplier / exporter company')],['name',c('Odgovorna osoba','Contact person')],['email','Email'],['phone',c('Telefon','Phone')]].map(([key,label])=><label key={key} className="grid gap-1">{label}<input type={key==='email'?'email':'text'} className={field} value={draft[key]} onChange={e=>setDraft({...draft,[key]:e.target.value})}/></label>)}<label className="grid gap-1">{c('Uloga','Role')}<select className={field} value={draft.role} onChange={e=>setDraft({...draft,role:e.target.value})}>{[['supplier',c('Dobavljač / prodavac','Supplier / seller')],['exporter',c('Izvoznik','Exporter')],['shipper',c('Pošiljalac','Shipper')]].map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><label className="grid gap-1">{c('Rok za dokumente','Documents due')}<input type="date" className={field} value={draft.due_date} onChange={e=>setDraft({...draft,due_date:e.target.value})}/></label></div><fieldset className="flex flex-wrap gap-3"><legend className="mb-2 font-semibold">{c('Tražena dokumentacija','Required documents')}</legend>{Object.entries(names).map(([key,label])=><label key={key} className="flex gap-2"><input type="checkbox" checked={draft.required_documents.includes(key)} onChange={e=>setDraft({...draft,required_documents:e.target.checked?[...draft.required_documents,key]:draft.required_documents.filter((x:string)=>x!==key)})}/>{label as string}</label>)}</fieldset><label className="grid gap-1">{c('Zahtjev / posebne upute','Request / special instructions')}<textarea className={field} value={draft.request_note} onChange={e=>setDraft({...draft,request_note:e.target.value})}/></label><Button size="sm" disabled={busy||!draft.company.trim()||!draft.name.trim()||!draft.email.trim()||!draft.required_documents.length} onClick={()=>void run({action:'invite',...draft,due_date:draft.due_date||null})}>{c('Pozovi na ovu pošiljku','Invite to this shipment')}</Button><p className="text-xs text-slate-500">{c('Postojeći korisnik dobija poziv u svojim nalozima. Za novog korisnika podijelite link; nakon registracije i potvrde e-maila može prihvatiti poziv.','Existing users receive an invitation in their orders. Share the link with new users; they can accept after signing up and verifying their email.')}</p></div>}
 {data.contacts.map((contact:Row)=>{const edits=updates[contact.id]||{},role=roles[contact.id]||contact.required_documents[0],docs=contact.requirements.flatMap((x:Row)=>x.documents);return <section key={contact.id} className="space-y-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700"><div className="flex flex-wrap justify-between gap-2"><div><h4 className="font-semibold">{contact.company} · {contact.name}</h4><p>{contact.role} · {contact.email} · {contact.phone}</p><p className="text-xs text-slate-500">{contact.status==='revoked'?c('Pristup opozvan','Access revoked'):contact.access==='active'?c('Pristup prihvaćen','Access accepted'):c('Poziv na čekanju','Invitation pending')}{contact.due_date?` · ${contact.due_date}`:''}</p></div>{data.can_manage&&contact.status!=='revoked'&&<div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={()=>void navigator.clipboard.writeText(`${window.location.origin}/?supply_order=${order}`).catch(e=>setError(e.message))}>{c('Kopiraj pozivni link','Copy invitation link')}</Button><Button size="sm" variant="outline" disabled={busy} onClick={()=>void run({action:'revoke',contact_id:contact.id,revision:contact.revision})}>{c('Opozovi pristup','Revoke access')}</Button></div>}</div>
 {contact.request_note&&<Notice tone="info">{contact.request_note}</Notice>}<ul className="space-y-1">{contact.requirements.map((req:Row)=><li key={req.role}>{names[req.role]} · {req.status==='reviewed'?c('Provjereno','Reviewed'):req.status==='supplied'?c('Dostavljeno — čeka pregled','Supplied — awaiting review'):c('Traži se','Requested')}{req.documents.map((doc:Row)=><button key={doc.id} className="ml-2 text-sky-700 underline dark:text-sky-300" onClick={()=>void api.transportOrders.document(order,doc.id,doc.name).catch(e=>setError(e.message))}>{doc.name}</button>)}</li>)}</ul>
 {data.can_manage&&!contact.required_documents.includes('other')&&contact.status!=='revoked'&&<Button size="sm" variant="outline" disabled={busy} onClick={()=>void run({action:'update',contact_id:contact.id,revision:contact.revision,required_documents:[...contact.required_documents,'other']})}>{c('Zatraži dodatni dokument','Request an additional document')}</Button>}
 {!data.can_manage&&contact.status!=='revoked'&&<><label className="grid gap-1">{c('Dostavljam dokument','Document to supply')}<select className={field} value={role} onChange={e=>setRoles({...roles,[contact.id]:e.target.value})}>{contact.required_documents.map((x:string)=><option key={x} value={x}>{names[x]}</option>)}</select></label><OrderDocumentPicker company={0} order={order} portalOrder={order} documentRole={role as 'ci'|'pl'|'cmr'|'other'} documents={docs} value={[]} selectable={false} onChange={()=>{}} onDocuments={()=>void load()} onBusy={setBusy} disabled={busy}/><label className="flex gap-2"><input type="checkbox" checked={edits.cargo_ready??contact.cargo_ready} onChange={e=>setUpdates({...updates,[contact.id]:{...edits,cargo_ready:e.target.checked}})}/>{c('Roba je spremna za preuzimanje','Cargo is ready for pickup')}</label>{[['pickup_address',c('Adresa preuzimanja','Pickup address')],['phone',c('Telefon odgovorne osobe','Contact phone')],['pickup_note',c('Napomena za preuzimanje','Pickup instructions')]].map(([key,label])=><label className="grid gap-1" key={key}>{label}<input className={field} value={edits[key]??contact[key]??''} onChange={e=>setUpdates({...updates,[contact.id]:{...edits,[key]:e.target.value}})}/></label>)}<Button size="sm" disabled={busy} onClick={()=>void run({action:'update',contact_id:contact.id,revision:contact.revision,...edits})}>{c('Potvrdi podatke za preuzimanje','Confirm pickup details')}</Button></>}
 {data.can_manage&&<p>{contact.cargo_ready?c('Roba spremna','Cargo ready'):c('Čeka se potvrda spremnosti robe','Awaiting cargo readiness')} · {contact.pickup_address||'—'} · {contact.pickup_note||'—'}</p>}</section>;})}
 </details>;
}
