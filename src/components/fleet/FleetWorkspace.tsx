import {useFormRecovery,restoreFormValue} from '../../hooks/useFormRecovery';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Building2, CalendarClock, Handshake, Plus, ShieldAlert, Truck } from 'lucide-react';
import type { Language } from '../../types';
import { api, ApiError } from '../../services/api';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { DataTable } from '../ui/DataTable';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { PageHeader } from '../ui/PageHeader';
import { RegisterVehicleModal } from '../modals/RegisterVehicleModal';
import { VehicleReturnModal } from '../tracking/VehicleReturnModal';
import { FleetOperationsPanel, useFleetScope, type FleetRow } from './FleetOperationsPanel';
import { fleetCopy, fleetField as field, statusKey } from './fleetCopy';
import { VehicleIllustration } from './VehicleIllustration';
import { RESOURCES,registryLabel } from './vehicleRegistry';
import { HandoverVehiclePicker } from './HandoverVehiclePicker';
import { FleetWorkflowAlerts } from './VehicleWorkflowPanel';
import { FleetCapacitySlider } from './FleetCapacitySlider';
import { VehicleDetailsDialog } from './VehicleDetailsDialog';
import { SegmentedControl } from '../ui/SegmentedControl';
import { SelectField } from '../modals/AddWarehouseModal/fields';


const sectionIcons = { vehicles: Truck, handovers: Handshake, obligations: CalendarClock, damages: ShieldAlert, depots: Building2 };
const states=['in_use','depot','maintenance','for_sale','sold','returned','stolen','active','available','idle'];

export function FleetWorkspace({lang,preferredCompany,global=false,onLegacy}:{lang:Language;preferredCompany?:number;global?:boolean;onLegacy:()=>void}) {
 const t=fleetCopy(lang),scope=useFleetScope(preferredCompany),{company,context}=scope;
 const [filters,setFilters]=useState({depot:'',search:'',status:'',archive:false,page:1,resource:'',legal:''});
 const {depot,status,archive,page,resource,legal}=filters;
 const [search,setSearch]=useState(''),[tab,setTab]=useState('vehicles'),[listError,setListError]=useState('');
 const setDepot=(value:string)=>setFilters(f=>({...f,depot:value,page:1}));
 const setStatus=(value:string)=>setFilters(f=>({...f,status:value,page:1}));
 const setArchive=(value:boolean)=>setFilters(f=>({...f,archive:value,page:1}));
 const setPage=(value:number|((page:number)=>number))=>setFilters(f=>({...f,page:typeof value==='function'?value(f.page):value}));
 const [data,setData]=useState<FleetRow|null>(null),[detail,setDetail]=useState<FleetRow|null>(null),[detailTab,setDetailTab]=useState('command'),[busy,setBusy]=useState(false),[loading,setLoading]=useState(false),[add,setAdd]=useState(false),[handover,setHandover]=useState<FleetRow|null>(null),[selectVehicle,setSelectVehicle]=useState(false);
 const [editVehicle,setEditVehicle]=useState<FleetRow|null>(null);
 const [statusDraft,setStatusDraft]=useState<FleetRow|null>(null),[depotDraft,setDepotDraft]=useState<FleetRow|null>(null),[serviceDraft,setServiceDraft]=useState<FleetRow|null>(null);
  const recovery31=useFormRecovery({module:"vehicles",formKey:'status-depot',recordKey:'new',companyId:company||undefined,submitPaths:[`^/fleet-operations/${company}/(?:vehicle-status|vehicle-depot)/[^/]+$`]},{statusDraft,depotDraft},recovered=>{setStatusDraft((previous:any)=>restoreFormValue(previous,recovered.statusDraft));setDepotDraft((previous:any)=>restoreFormValue(previous,recovered.depotDraft));},{active:!!statusDraft||!!depotDraft,scopeReady:!!(company)&&(!!context)});

  const recovery30=useFormRecovery({module:"maintenance",formKey:"FleetWorkspace",recordKey:String(serviceDraft?.id||'new'),companyId:company||undefined,submitPaths:[`^/fleet-operations/${company}/vehicle-service/[^/]+$`]},{serviceDraft},recovered=>{setServiceDraft((previous:any)=>restoreFormValue(previous,recovered.serviceDraft));},{active:!!serviceDraft,scopeReady:!!(company)&&(!!context)});

 const sequence=useRef(0),detailSequence=useRef(0),listRequest=useRef<AbortController|null>(null);
 const can=(ability:string)=>context?.abilities?.includes(ability);
 const load=useCallback(async()=>{if(!company||!context)return;listRequest.current?.abort();const controller=new AbortController();listRequest.current=controller;const n=++sequence.current;setLoading(true);try{const q=new URLSearchParams({depot_id:depot,search:filters.search,status,include_archived:archive?'1':'0',page:String(page),resource_type:resource,legal_category:legal});const r=await api.fleetOperations.get(company,`overview?${q}`,{signal:controller.signal});if(n===sequence.current){setData(r.data);setListError('');}}catch(e){if(n===sequence.current&&!controller.signal.aborted)setListError(e instanceof ApiError&&e.status>=500?(e.code==='DATABASE_BUSY'?'Baza je trenutno zauzeta. Pokušajte ponovo za nekoliko trenutaka.':'Usluga je trenutno nedostupna. Pokušajte ponovo.'):(e as Error).message);}finally{if(n===sequence.current)setLoading(false);}},[company,!!context,depot,filters.search,status,archive,page,resource,legal]);
 useEffect(()=>{const timer=setTimeout(()=>setFilters(f=>f.search===search?f:{...f,search,page:1}),300);return()=>clearTimeout(timer);},[search]);
 useEffect(()=>{setDepot('');setEditVehicle(null);setData(null);setDetail(null);setListError('');setStatusDraft(null);setDepotDraft(null);setServiceDraft(null);setHandover(null);setSelectVehicle(false);setPage(1);setTab('vehicles');detailSequence.current++;return()=>{sequence.current++;detailSequence.current++;};},[company]);
 useEffect(()=>{setDetail(null);detailSequence.current++;},[depot,filters.search,status,archive,resource,legal]);
 useEffect(()=>{void load();return()=>{sequence.current++;listRequest.current?.abort();};},[load]);
 const run=async(fn:()=>Promise<unknown>)=>{if(busy)return;setBusy(true);scope.setError('');try{await fn();await scope.refresh();await load();}catch(e){scope.setError((e as Error).message);}finally{setBusy(false);}};
 const open=async(id:number,section='command')=>{const n=++detailSequence.current;setDetail(null);setDetailTab(section);try{const r=await api.fleetOperations.get(company,`vehicle-details/${id}`);if(n===detailSequence.current)setDetail(r.data);}catch(e){if(n===detailSequence.current)scope.setError((e as Error).message);}};
 const contextVehicles=(context?.vehicles||[]).filter((v:FleetRow)=>!depot||(depot==='unassigned'?!v.depot_id:String(v.depot_id)===depot));
 const controlledScope={...scope,context:context?{...context,vehicles:contextVehicles}:null};
 const vehicle=detail?.vehicle;
 const closeDetail=()=>{detailSequence.current++;setDetail(null);};
 const refreshDetail=async(id:number)=>{
   const request=detailSequence.current;
   await scope.refresh();
   const response=await api.fleetOperations.get(company,`vehicle-details/${id}`);
   if(request===detailSequence.current)setDetail(response.data);
 };
 const sections=[['vehicles','Vozila'],['handovers','Primopredaje'],['obligations','Rokovi i provjere'],
   ...(can('damage')?[['damages','Štete']]:[]),...(can('depots')?[['depots','Depoi i pristupi']]:[])]
   .filter(([key])=>!['handovers','damages'].includes(key)||context?.role!=='workshop');
 return <div className="space-y-3">
  <PageHeader icon={Truck} title={t(global?'Globalna flota':'Moja flota')} subtitle={t('Vozila, depoi, zaduženja i stanje flote')} actions={<div className="flex flex-wrap gap-2">{context?.role!=='workshop'&&<Button variant="outline" onClick={onLegacy}>{t('Dokumenti i statistika')}</Button>}{can('handover')&&<Button variant="outline" disabled={!company} onClick={()=>setSelectVehicle(true)}><Handshake className="mr-2 h-4 w-4"/>{t('Primopredaja vozila')}</Button>}{can('create')&&<Button disabled={!company} onClick={()=>setAdd(true)}><Plus className="mr-2 h-4 w-4"/>{t('Dodaj vozilo')}</Button>}</div>}/>
  {global&&<div className="max-w-xs">
    <SelectField aria-label={t('Kompanija')} value={String(company)} onChange={e=>scope.setCompany(Number(e.target.value))}>
      <option value="0">{t('Kompanija')}</option>
      {scope.companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
    </SelectField>
  </div>}
  <div className="flex flex-wrap items-center gap-2">
    <div className="max-w-full overflow-x-auto whitespace-nowrap">
      <SegmentedControl value={tab} onChange={setTab} label={t('Moja flota')}
        options={sections.map(([value,label])=>({value,label:t(label),icon:sectionIcons[value]}))}/>
    </div>
    <div className="min-w-40 flex-1 sm:max-w-[168px]">
      <SelectField aria-label={t('Aktivni depoi')} value={depot} onChange={e=>setDepot(e.target.value)}>
        <option value="">{t('Svi dozvoljeni depoi')}</option>
        {context?.all_depots&&<option value="unassigned">{t('Nerazvrstano')}</option>}
        {context?.depot_records?.map((d:FleetRow)=><option key={d.id} value={d.id}>{d.code} ? {d.name}{!d.active?` ? ${t('Neaktivan')}`:''}</option>)}
      </SelectField>
    </div>
    {tab==='vehicles'&&<>
      <div className="min-w-36 flex-1 sm:max-w-36">
        <SelectField aria-label={t('Vrsta sredstva')} value={resource} onChange={e=>setFilters(f=>({...f,resource:e.target.value,page:1}))}>
          <option value="">{t('Sve vrste vozila')}</option>
          {RESOURCES.map(([code])=><option key={code} value={code}>{registryLabel(lang,code)}</option>)}
        </SelectField>
      </div>
      <div className="min-w-32 flex-1 sm:max-w-32">
        <SelectField aria-label={t('Homologacijska kategorija')} value={legal} onChange={e=>setFilters(f=>({...f,legal:e.target.value,page:1}))}>
          <option value="">{t('Sve kategorije')}</option>
          {['N1','N2','N3','O1','O2','O3','O4'].map(code=><option key={code}>{code}</option>)}
        </SelectField>
      </div>
    </>}
    <Button variant="outline" disabled={busy||loading||!company} onClick={()=>void run(async()=>{})}>{t('Osvježi')}</Button>
  </div>
  {scope.error&&<Notice tone="bad">{scope.error}</Notice>}
  {listError&&<Notice tone="bad"><div className="flex flex-wrap items-center gap-3"><span>{t(listError)}</span><Button size="sm" variant="outline" disabled={loading} onClick={()=>void load()}>{t("Osvježi")}</Button></div></Notice>}
  {(loading||listError)&&data&&<p role="status" className="text-xs text-slate-500">{t(loading?"Učitavanje…":"Prikazani su prethodno učitani podaci.")}</p>}
  {!company&&<Notice tone="info">{t('Nema pristupa floti.')}</Notice>}
  {(tab==='handovers'||tab==='damages')&&<FleetOperationsPanel key={tab} initialTab={tab} hideNavigation lang={lang} preferredCompany={company} suppliedScope={controlledScope} suppliedDepot={depot} onChanged={()=>void load()}/>}
  {tab==='obligations'&&<FleetWorkflowAlerts key={company} company={company} depot={depot} lang={lang} onOpen={id=>{setTab('vehicles');void open(id,'workflow');}}/>}
  {tab==='depots'&&context&&<DepotSettings key={company} lang={lang} company={company} context={context} onChanged={scope.refresh}/>}
  {tab==='vehicles'&&<>
   {company>0&&context&&<FleetCapacitySlider company={company} lang={lang} vehicles={contextVehicles}/>}
   <div className="flex gap-2 overflow-x-auto pb-1"><button className="min-w-28 rounded-xl border border-slate-200 bg-white p-3 text-left dark:border-slate-800 dark:bg-slate-900" onClick={()=>setStatus('')}><p className="text-xs text-slate-500">{t('Sva vozila')}</p><strong className="text-2xl">{data?.total??'—'}</strong></button>{states.filter(s=>(data?.counts?.[s]||0)>0||states.indexOf(s)<7).map(s=><button key={s} onClick={()=>setStatus(status===s?'':s)} className={`min-w-28 rounded-xl border p-3 text-left ${status===s?'border-primary bg-primary/5':'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'}`}><p className="text-xs text-slate-500">{t(statusKey[s]||s)}</p><strong className="text-2xl">{data?.counts?.[s]??0}</strong></button>)}</div>
   <div className="flex flex-wrap items-center gap-3"><input className={`${field} sm:max-w-sm`} aria-label={t('Pretraga')} placeholder={t('Tablice, VIN, model…')} value={search} onChange={e=>setSearch(e.target.value)}/><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={archive} onChange={e=>setArchive(e.target.checked)}/>{t('Uključi arhivirana vozila')}</label><span className="text-xs text-slate-500">{t('Brojači uključuju arhivu u odabranom obuhvatu.')}</span></div>
   <Card className="min-w-0" contentClassName="p-0"><div className="overflow-x-auto"><DataTable className="whitespace-nowrap text-sm"><thead><tr>{['Vozilo','Tablice','Vozač','Depo i grad','Aktivne ture','Status','Kilometraža','Servis','Akcije'].map(x=><th key={x}>{t(x)}</th>)}</tr></thead><tbody>{data?.vehicles?.data?.map((v:FleetRow)=><tr key={v.id} onClick={()=>void open(v.id)} className={vehicle?.id===v.id?'bg-primary/5 cursor-pointer':'cursor-pointer hover:bg-sky-50/50 dark:hover:bg-slate-800/40'}><td><button className="flex items-center gap-2 text-left font-bold text-primary" onClick={e=>{e.stopPropagation();void open(v.id);}}><VehicleIllustration compact vehicle={v} label={t("Generički prikaz vozila")}/><span>{v.registration_number}<span className="block text-xs font-normal text-slate-500">{registryLabel(lang,v.features?.resource_type||v.vehicle_type||t("Vozilo"))}</span></span></button></td><td className="font-bold">{v.registration_number}</td><td>{v.assigned_driver?.name||'—'}</td><td>{v.depot_label||t('Nerazvrstano')}</td><td>{v.active_tours?.map((a:FleetRow)=>`${a.partner} · ${a.tour_code}`).join(', ')||'—'}</td><td>{t(statusKey[v.status]||v.status)}{v.dispatch_blocked?` · ${t('Blokirano')}`:''}</td><td>{v.last_mileage!=null?`${Number(v.last_mileage).toLocaleString()} km`:'—'}</td><td>{v.features?.next_service||'—'}</td><td><Button size="sm" variant="outline" onClick={e=>{e.stopPropagation();void open(v.id);}}>{t('Pregled')}</Button></td></tr>)}</tbody></DataTable></div>{!data?.vehicles?.data?.length&&<p className="p-6 text-sm text-slate-500">{t(loading?'Učitavanje…':'Nema zapisa.')}</p>}<div className="flex items-center justify-end gap-2 p-3"><Button size="sm" variant="outline" disabled={page<=1||loading} onClick={()=>setPage(p=>p-1)}>{t('Prethodna')}</Button><span className="text-sm">{page} / {data?.vehicles?.last_page||1}</span><Button size="sm" variant="outline" disabled={page>=(data?.vehicles?.last_page||1)||loading} onClick={()=>setPage(p=>p+1)}>{t('Sljedeća')}</Button></div></Card>
  </>}
  {vehicle&&detail&&<VehicleDetailsDialog
    key={vehicle.id} lang={lang} company={company} context={context} detail={detail}
    tab={detailTab} onTabChange={setDetailTab} onClose={closeDetail} can={ability=>!!can(ability)}
    onEdit={()=>setEditVehicle(vehicle)} onHandover={()=>setHandover(vehicle)}
    onStatus={()=>setStatusDraft({...vehicle,reason:''})} onDepot={()=>setDepotDraft({...vehicle,reason:''})}
    onService={()=>setServiceDraft({id:vehicle.id,next_service:vehicle.features?.next_service||'',reason:''})}
    onOpenLog={section=>{closeDetail();setTab(section);}}
    onChanged={()=>refreshDetail(vehicle.id)} onListChanged={()=>void load()}
  />}
  {editVehicle&&<RegisterVehicleModal open lang={lang} companyId={company} initialVehicle={editVehicle} onClose={()=>setEditVehicle(null)} onCreated={()=>{setEditVehicle(null);void run(async()=>{if(vehicle)await refreshDetail(vehicle.id);});}}/>}
  {add&&<RegisterVehicleModal open lang={lang} companyId={company} depotId={depot&&depot!=='unassigned'?Number(depot):undefined} onClose={()=>setAdd(false)} onCreated={()=>{setAdd(false);void run(async()=>{});}}/>}
  {selectVehicle&&context&&<HandoverVehiclePicker key={company} company={company} context={context} vehicles={contextVehicles} lang={lang} onClose={()=>setSelectVehicle(false)} onSelect={v=>{setSelectVehicle(false);setHandover(v);}}/>}
  {handover&&<VehicleReturnModal open lang={lang} companyId={company} fleetContext={context||undefined} initialVehicle={handover} drivers={context?.drivers||[]} depots={context?.depot_records||[]} vehicleId={handover.id} vehicleName={handover.registration_number} onClose={()=>setHandover(null)} onChangeVehicle={()=>{setHandover(null);setSelectVehicle(true);}} onCompleted={()=>{setHandover(null);void run(async()=>{if(vehicle)await refreshDetail(vehicle.id);});}}/>}
  {serviceDraft&&<Dialog title={t('Uredi servis')} closeLabel={t('Zatvori')} onClose={()=>setServiceDraft(null)} closeDisabled={busy} footer={<Button disabled={busy||!serviceDraft.reason.trim()} onClick={()=>void run(async()=>{await api.fleetOperations.send(company,`vehicle-service/${serviceDraft.id}`,serviceDraft,'PATCH');setServiceDraft(null);if(vehicle)await refreshDetail(vehicle.id);})}>{t('Sačuvaj')}</Button>}><div className="space-y-3">{scope.error&&<Notice tone="bad">{scope.error}</Notice>}<label className="grid gap-1 text-sm">{t('Sljedeći servis')}<input className={field} value={serviceDraft.next_service} onChange={e=>setServiceDraft({...serviceDraft,next_service:e.target.value})}/></label><textarea className={field} placeholder={t('Razlog promjene')} value={serviceDraft.reason} onChange={e=>setServiceDraft({...serviceDraft,reason:e.target.value})}/></div></Dialog>}
  {statusDraft&&<Dialog title={t('Promjena statusa')} closeLabel={t('Zatvori')} onClose={()=>setStatusDraft(null)} closeDisabled={busy} footer={<Button disabled={busy||!statusDraft.reason.trim()} onClick={()=>void run(async()=>{await api.fleetOperations.send(company,`vehicles/${statusDraft.id}`,{status:statusDraft.status,dispatch_blocked:!!statusDraft.dispatch_blocked,reason:statusDraft.reason},'PATCH');setStatusDraft(null);if(vehicle)await refreshDetail(vehicle.id);})}>{t('Sačuvaj')}</Button>}><div className="space-y-3">{scope.error&&<Notice tone="bad">{scope.error}</Notice>}<select className={field} value={statusDraft.status} onChange={e=>setStatusDraft({...statusDraft,status:e.target.value})}>{states.filter(s=>context?.role==='workshop'?['maintenance','depot'].includes(s):s!=='returned').map(s=><option key={s} value={s}>{t(statusKey[s]||s)}</option>)}</select><label className="flex gap-2 text-sm"><input type="checkbox" disabled={context?.role==='workshop'} checked={!!statusDraft.dispatch_blocked} onChange={e=>setStatusDraft({...statusDraft,dispatch_blocked:e.target.checked})}/>{t('Blokiraj vozilo za vožnju')}</label><textarea className={field} placeholder={t('Razlog promjene')} value={statusDraft.reason} onChange={e=>setStatusDraft({...statusDraft,reason:e.target.value})}/><p className="text-xs text-slate-500">{t('Za povrat rentanog vozila koristi primopredaju.')}</p></div></Dialog>}
  {depotDraft&&<Dialog title={t('Dodjela depoa')} closeLabel={t('Zatvori')} onClose={()=>setDepotDraft(null)} closeDisabled={busy} footer={<Button disabled={busy||!depotDraft.reason.trim()} onClick={()=>void run(async()=>{await api.fleetOperations.send(company,`vehicle-depots/${depotDraft.id}`,{home_depot_id:depotDraft.home_depot_id||null,depot_id:depotDraft.depot_id||null,reason:depotDraft.reason},'PATCH');setDepotDraft(null);if(vehicle)await refreshDetail(vehicle.id);})}>{t('Sačuvaj')}</Button>}><div className="space-y-3">{scope.error&&<Notice tone="bad">{scope.error}</Notice>}{['home_depot_id','depot_id'].map(key=><label className="grid gap-1 text-sm" key={key}>{t(key==='home_depot_id'?'Matični depo':'Trenutni depo')}<select className={field} value={depotDraft[key]||''} onChange={e=>setDepotDraft({...depotDraft,[key]:Number(e.target.value)||null})}><option value="">{t('Nerazvrstano')}</option>{context?.depot_records?.filter((d:FleetRow)=>d.active).map((d:FleetRow)=><option key={d.id} value={d.id}>{d.code} · {d.name}</option>)}</select></label>)}<textarea className={field} placeholder={t('Razlog promjene')} value={depotDraft.reason} onChange={e=>setDepotDraft({...depotDraft,reason:e.target.value})}/></div></Dialog>}
 </div>;
}

function DepotSettings({lang,company,context,onChanged}:{lang:Language;company:number;context:FleetRow;onChanged:()=>Promise<void>}) {
 const t=fleetCopy(lang),[draft,setDraft]=useState<FleetRow|null>(null),[permission,setPermission]=useState<FleetRow|null>(null),[members,setMembers]=useState<FleetRow[]>([]),[scopes,setScopes]=useState<FleetRow[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const recovery32=useFormRecovery({module:"vehicles",formKey:'depot-form',recordKey:'new',companyId:company||undefined,submitPaths:[`^/fleet-operations/${company}/depots(?:/[^/]+)?$`]},{draft},recovered=>{setDraft((previous:any)=>restoreFormValue(previous,recovered.draft));},{active:!!draft,scopeReady:!!(company)});

 useEffect(()=>{let live=true;api.fleetOperations.get(company,'permissions').then(r=>{if(live){setMembers(r.data.members);setScopes(r.data.scopes);}}).catch(e=>{if(live)setError(e.message);});return()=>{live=false;};},[company]);
 const run=async(fn:()=>Promise<unknown>)=>{setBusy(true);setError('');try{await fn();await onChanged();const r=await api.fleetOperations.get(company,'permissions');setScopes(r.data.scopes);}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 const ids=(v:unknown):number[]=>Array.isArray(v)?v:typeof v==='string'?JSON.parse(v):[];
 return <div className="space-y-3">{error&&<Notice tone="bad">{error}</Notice>}<div className="flex gap-2"><Button onClick={()=>setDraft({code:'',name:'',city:'',address:'',active:true})}><Building2 className="mr-2 h-4 w-4"/>{t('Dodaj depo')}</Button><Button variant="outline" onClick={()=>setPermission({user_id:'',fleet_role:'dispatcher',all_depots:false,depot_ids:[],vehicle_ids:[]})}>{t('Dodijeli pristup')}</Button></div><Card contentClassName="p-0"><div className="overflow-x-auto"><DataTable><thead><tr>{['Kod','Depo i grad','Grad','Status','Akcije'].map(x=><th key={x}>{t(x)}</th>)}</tr></thead><tbody>{context.depot_records?.map((d:FleetRow)=><tr key={d.id}><td>{d.code}</td><td>{d.name}</td><td>{d.city||'—'}</td><td>{t(d.active?'Aktivan':'Neaktivan')}</td><td><Button size="sm" variant="outline" onClick={()=>setDraft({...d,active:!!d.active})}>{t('Uredi')}</Button></td></tr>)}</tbody></DataTable></div></Card><Card contentClassName="p-0"><div className="overflow-x-auto"><DataTable><thead><tr>{['Član tima','Uloga','Obuhvat','Akcije'].map(x=><th key={x}>{t(x)}</th>)}</tr></thead><tbody>{scopes.map(s=><tr key={s.id}><td>{members.find(m=>m.id===s.user_id)?.name||s.user_id}</td><td>{t(s.fleet_role)}</td><td>{s.fleet_role==='workshop'?ids(s.vehicle_ids).map(id=>context.vehicles.find((v:FleetRow)=>v.id===id)?.registration_number||id).join(', '):s.all_depots?t('Svi depoi'):ids(s.depot_ids).map(id=>context.depot_records.find((d:FleetRow)=>d.id===id)?.name||id).join(', ')||t('Bez pristupa')}</td><td><Button variant="outline" size="sm" onClick={()=>setPermission({...s,all_depots:!!s.all_depots,depot_ids:ids(s.depot_ids),vehicle_ids:ids(s.vehicle_ids)})}>{t('Uredi')}</Button></td></tr>)}</tbody></DataTable></div></Card>
 {draft&&<Dialog title={t(draft.id?'Uredi depo':'Dodaj depo')} closeLabel={t('Zatvori')} onClose={()=>setDraft(null)} closeDisabled={busy} footer={<Button disabled={busy||!draft.code.trim()||!draft.name.trim()} onClick={()=>void run(async()=>{await api.fleetOperations.send(company,draft.id?`depots/${draft.id}`:'depots',draft,draft.id?'PATCH':'POST');setDraft(null);})}>{t('Sačuvaj')}</Button>}><div className="space-y-3">{error&&<Notice tone="bad">{error}</Notice>}{[['code','Kod'],['name','Naziv'],['city','Grad'],['address','Adresa']].map(([key,label])=><label className="grid gap-1 text-sm" key={key}>{t(label)}<input className={field} value={draft[key]||''} onChange={e=>setDraft({...draft,[key]:e.target.value})}/></label>)}<label className="flex gap-2"><input type="checkbox" checked={draft.active} onChange={e=>setDraft({...draft,active:e.target.checked})}/>{t('Aktivan')}</label></div></Dialog>}
 {permission&&<Dialog title={t('Dodijeli pristup')} closeLabel={t('Zatvori')} onClose={()=>setPermission(null)} closeDisabled={busy} footer={<Button disabled={busy||!permission.user_id} onClick={()=>void run(async()=>{await api.fleetOperations.send(company,`permissions/${permission.user_id}`,permission,'PUT');setPermission(null);})}>{t('Sačuvaj')}</Button>}><div className="space-y-3">{error&&<Notice tone="bad">{error}</Notice>}<select className={field} aria-label={t('Član tima')} value={permission.user_id} onChange={e=>setPermission({...permission,user_id:Number(e.target.value)})}><option value="">{t('Član tima')}</option>{members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select><select className={field} value={permission.fleet_role} onChange={e=>setPermission({...permission,fleet_role:e.target.value})}>{['fleet_manager','depot_manager','dispatcher','workshop','driver'].map(role=><option value={role} key={role}>{t(role)}</option>)}</select>{permission.fleet_role!=='workshop'&&<label className="flex gap-2"><input type="checkbox" checked={permission.all_depots} onChange={e=>setPermission({...permission,all_depots:e.target.checked})}/>{t('Svi depoi')}</label>}<p className="text-xs text-slate-500">{t('Prazan izbor bez opcije svi depoi ukida pristup.')}</p>{(permission.fleet_role==='workshop'?context.vehicles:context.depot_records).map((item:FleetRow)=>{const key=permission.fleet_role==='workshop'?'vehicle_ids':'depot_ids';return <label className="flex gap-2 text-sm" key={item.id}><input type="checkbox" checked={permission[key].includes(item.id)} onChange={e=>setPermission({...permission,[key]:e.target.checked?[...permission[key],item.id]:permission[key].filter((id:number)=>id!==item.id)})}/>{item.registration_number||`${item.code} · ${item.name}`}</label>;})}</div></Dialog>}
 </div>;
}
