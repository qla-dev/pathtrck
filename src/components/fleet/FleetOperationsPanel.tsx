import { formSubtitle } from '../../lib/formSubtitles';
import { useWorkspace } from '../workspace/useWorkspace';
import {useFormRecovery,restoreFormValue} from '../../hooks/useFormRecovery';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, ClipboardCheck, Eye, Plus } from 'lucide-react';
import type { Language } from '../../types';
import { api } from '../../services/api';
import { Button } from '../ui/Button';
import { TableActionButton } from '../ui/TableActionButton';
import { DataTable } from '../ui/DataTable';
import { Dialog } from '../ui/Dialog';
import { InlineLoading } from '../ui/InlineDataState';
import { Notice } from '../ui/Notice';
import { VehicleReturnModal } from '../tracking/VehicleReturnModal';
import { fleetCopy, fleetField as field, eventLabel, fleetEventText } from './fleetCopy';
import { HandoverVehiclePicker } from './HandoverVehiclePicker';

export type FleetRow=Record<string,any>;
export function useFleetScope(enabled = true) {
  const { companyId } = useWorkspace();
  const [companies, setCompanies] = useState<{ id: number; name: string }[]>([]);
  // A vehicle detail can belong to an external fleet. The module itself follows the account.
  const [recordCompany, setRecordCompany] = useState<number>();
  const company = enabled ? companies.find(row => row.id === (recordCompany ?? companyId))?.id ?? 0 : 0;
  const [companyContext, setCompanyContext] = useState<{ company: number; data: FleetRow } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    api.fleetOperations.companies().then(({ data }) => {
      if (!active) return;
      setCompanies(data);
    }).catch(error => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [enabled]);

  const currentCompany = useRef(company);
  currentCompany.current = company;
  const refresh = useCallback(async () => {
    if (!company) return;
    const { data } = await api.fleetOperations.get(company, 'context');
    if (currentCompany.current === company) setCompanyContext({ company, data });
  }, [company]);

  useEffect(() => {
    setError('');
    setCompanyContext(null);
    if (!company) return;
    const controller = new AbortController();
    api.fleetOperations.get(company, 'context', { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setCompanyContext({ company, data });
    }).catch(error => {
      if (!controller.signal.aborted) setError(error.message);
    });
    return () => controller.abort();
  }, [company]);

  const context = companyContext?.company === company ? companyContext.data : null;
  return { companies, company, setRecordCompany, context, error, setError, refresh };
}

export async function openFleetFile(company:number,file:FleetRow,legacy=false){
 const blob=legacy?await api.vehicleReturns.photo(file.id):await api.fleetOperations.file(company,file.id);
 const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function Photo({company,file,legacy=false}:{company:number;file:FleetRow;legacy?:boolean}){
 const [url,setUrl]=useState('');useEffect(()=>{let active=true,objectUrl='';(legacy?api.vehicleReturns.photo(file.id):api.fleetOperations.file(company,file.id)).then(blob=>{objectUrl=URL.createObjectURL(blob);if(active)setUrl(objectUrl);else URL.revokeObjectURL(objectUrl);}).catch(()=>{});return()=>{active=false;if(objectUrl)URL.revokeObjectURL(objectUrl);};},[company,file.id,legacy]);
 return <a href={url||undefined} target="_blank" rel="noreferrer" className="block"><img className="h-32 w-full rounded-xl object-cover" src={url||undefined} alt={file.name}/></a>;
}
export function FleetOperationsPanel({
  lang, tab, scope, suppliedDepot, initialVehicle, initialDamage, autoHandover, onAutoHandoverConsumed, onChanged,
}: {
  lang: Language;
  tab: 'handovers' | 'damages';
  scope: ReturnType<typeof useFleetScope>;
  suppliedDepot?: string;
  initialVehicle?: number;
  initialDamage?: number;
  autoHandover?: boolean;
  onAutoHandoverConsumed?: () => void;
  onChanged: () => void;
}) {
 const t=fleetCopy(lang),{company,context}=scope;
 const [rows,setRows]=useState<FleetRow[]>([]),[page,setPage]=useState(1),[lastPage,setLastPage]=useState(1),[filter,setFilter]=useState(''),[vehicle,setVehicle]=useState(initialVehicle?String(initialVehicle):''),[depot,setDepot]=useState(''),[from,setFrom]=useState(''),[to,setTo]=useState('');
 const [busy,setBusy]=useState(false),[loading,setLoading]=useState(false),[detail,setDetail]=useState<FleetRow|null>(null),[damage,setDamage]=useState<FleetRow|null>(null),[selection,setSelection]=useState(false),[handoverVehicle,setHandoverVehicle]=useState<FleetRow|null>(null),[linkedCase,setLinkedCase]=useState(''),[description,setDescription]=useState(''),[block,setBlock]=useState(false);
 const requestSequence=useRef(0);
 const load=useCallback(async()=>{if(!company||!context)return;const sequence=++requestSequence.current;setLoading(true);try{const q=new URLSearchParams({page:String(page)});if(vehicle)q.set('vehicle_id',vehicle);if(filter)q.set(tab==='handovers'?'review_status':'status',filter);if(depot)q.set('depot_name',depot);if(suppliedDepot)q.set('depot_id',suppliedDepot);if(from)q.set('from',from);if(to)q.set('to',to);const r=await api.fleetOperations.get(company,`${tab}?${q}`);if(sequence!==requestSequence.current)return;setRows(r.data.data);setLastPage(r.data.last_page);}finally{if(sequence===requestSequence.current)setLoading(false);}},[company,!!context,tab,page,vehicle,filter,depot,from,to,suppliedDepot]);
 const run=async(fn:()=>Promise<unknown>)=>{if(busy)return;setBusy(true);scope.setError('');try{await fn();await scope.refresh();await load();onChanged?.();}catch(e){scope.setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 useEffect(()=>{setRows([]);setDetail(null);setDamage(null);setSelection(false);setHandoverVehicle(null);setPage(1);},[company]);
 useEffect(()=>{void load().catch(e=>scope.setError(e.message));return()=>{requestSequence.current++;};},[load]);
 useEffect(()=>{setVehicle(initialVehicle?String(initialVehicle):'');},[initialVehicle]);
 useEffect(()=>{if(autoHandover&&tab==='handovers'){setSelection(true);onAutoHandoverConsumed?.();}},[autoHandover,tab]);
 const preview=async(id:number)=>{const r=await api.fleetOperations.get(company,`handovers/${id}`);setDetail(r.data);setDescription(r.data.handover.notes||'');setLinkedCase('');setBlock(false);};
 const openDamage=async(id:number)=>{setDamage((await api.fleetOperations.get(company,`damages/${id}`)).data);};
 useEffect(()=>{if(company&&context?.abilities?.includes('damage')&&initialDamage)void openDamage(initialDamage).catch(e=>scope.setError(e.message));},[company,!!context,initialDamage]);
 const vehicles:FleetRow[]=context?.vehicles||[];
 const review=async(decision:string)=>{const r=await api.fleetOperations.send(company,`handovers/${detail!.handover.id}/review`,{decision,description,block_vehicle:block,existing_damage_id:linkedCase?Number(linkedCase):null});setDetail(null);if(r.data.damage_id)await openDamage(r.data.damage_id);};
 return <section className="space-y-3">
 <div className="flex flex-wrap items-center gap-2">
   <Button variant="outline" disabled={busy || loading || !company} onClick={() => void run(async () => {})}>{t('Osvježi')}</Button>
   {tab === 'handovers' && context?.abilities?.includes('handover') && (
     <Button onClick={() => setSelection(true)}><Plus className="mr-1 h-4 w-4" />{t('Primopredaja vozila')}</Button>
   )}
   {loading && <InlineLoading label={t('Učitavanje…')} />}
 </div>
 {(tab==='handovers'||tab==='damages')&&<div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-6"><select aria-label={t('Vozilo')} className={field} value={vehicle} onChange={e=>{setVehicle(e.target.value);setPage(1);}}><option value="">{t('Sva vozila')}</option>{vehicles.map(v=><option key={v.id} value={v.id}>{v.registration_number}</option>)}</select><select aria-label={t('Status')} className={field} value={filter} onChange={e=>{setFilter(e.target.value);setPage(1);}}><option value="">{t('Svi statusi')}</option>{(tab==='handovers'?[['pending','Čeka pregled'],['confirmed','Završena']]:[['reported','Prijavljeno'],['in_progress','U obradi'],['closed','Zatvoreno']]).map(([k,l])=><option key={k} value={k}>{t(l)}</option>)}</select>{tab==='handovers'&&<><input aria-label={t('Depo i grad')} className={field} placeholder={t('Depo i grad')} value={depot} onChange={e=>{setDepot(e.target.value);setPage(1);}}/><input aria-label={t('Od')} type="date" className={field} value={from} onChange={e=>{setFrom(e.target.value);setPage(1);}}/><input aria-label={t('Do')} type="date" className={field} value={to} onChange={e=>{setTo(e.target.value);setPage(1);}}/></>}</div>}
 {(tab==='handovers'||tab==='damages')&&<div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800"><DataTable className="text-sm"><thead><tr>{(tab==='handovers'?['Datum','Tablice','Predao','Preuzeo','Depo i grad','Status','Kontrolisao','Akcije']:['Datum','Tablice','Opis štete','Status','Akcije']).map(x=><th key={x} className="last:text-right">{t(x)}</th>)}</tr></thead><tbody>{rows.map(r=>tab==='handovers'?<tr key={r.id} className={r.review_status==='pending'?'bg-red-50 dark:bg-red-950/30':'bg-emerald-50 dark:bg-emerald-950/20'}><td>{new Date(r.effective_at).toLocaleString()}</td><td className="font-bold">{r.plate}</td><td>{r.from_driver||'—'}</td><td>{r.to_driver||t(({depot:'Na depou ili parkingu',workshop:'U radionici',returned:'Vraćen najmodavcu'} as FleetRow)[r.destination]||'—')}</td><td>{r.depot_name||'—'}</td><td>{t(r.review_status==='pending'?'Čeka pregled':'Završena')}{r.damage_id?` · ${t('Šteta prijavljena')} #${r.damage_id}`:''}</td><td>{r.reviewer||'—'}</td>
   <td className="text-right">
     <TableActionButton icon={Eye} label={t('Pregled')} onClick={() => void run(() => preview(r.id))} />
   </td></tr>:<tr key={r.id}><td>#{r.id} · {new Date(r.created_at).toLocaleDateString()}</td><td>{r.registration_number}</td><td>{r.description}</td><td>{t(({reported:'Prijavljeno',in_progress:'U obradi',closed:'Zatvoreno'} as FleetRow)[r.status])}</td>
   <td className="text-right">
     <TableActionButton icon={Eye} label={t('Pregled')} onClick={() => void run(() => openDamage(r.id))} />
   </td></tr>)}</tbody></DataTable>{!rows.length&&!loading&&<p className="p-5 text-sm text-slate-500">{t('Nema zapisa.')}</p>}</div>}
 {(tab==='handovers'||tab==='damages')&&<div className="flex items-center justify-end gap-2"><Button size="sm" variant="outline" disabled={page<=1||loading} onClick={()=>setPage(p=>p-1)}>{t('Prethodna')}</Button><span>{page} / {lastPage}</span><Button size="sm" variant="outline" disabled={page>=lastPage||loading} onClick={()=>setPage(p=>p+1)}>{t('Sljedeća')}</Button></div>}
 {tab === 'damages' && Boolean(context?.notifications?.length) && (
   <details className="rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-800">
     <summary className="cursor-pointer text-sm font-semibold">{t('Obavijesti')} ({context?.unread_count || context?.notifications?.length})</summary>
     <div className="mt-2 space-y-2">
       {context?.notifications?.map((item: FleetRow) => (
         <div key={item.id} className="flex flex-wrap items-center gap-2">
           <Bell className="h-4 w-4 text-amber-500" />
           <button type="button" className="flex-1 cursor-pointer text-left text-sm" onClick={() => void run(() => openDamage(item.damage_id))}>
             <b>{item.registration_number} · #{item.damage_id}</b> {item.description}
           </button>
           <Button size="sm" variant="outline" onClick={() => void run(() => api.fleetOperations.send(company, `notifications/${item.id}/read`, {}))}>
             {t('Označi pročitano')}
           </Button>
         </div>
       ))}
     </div>
   </details>
 )}
 {selection&&context&&<HandoverVehiclePicker key={company} company={company} context={context} vehicles={vehicles} lang={lang} onClose={()=>setSelection(false)} onSelect={v=>{setSelection(false);setHandoverVehicle(v);}}/>}
 {handoverVehicle&&<VehicleReturnModal open vehicleId={handoverVehicle.id} vehicleName={handoverVehicle.registration_number} initialVehicle={handoverVehicle} fleetContext={context||undefined} lang={lang} companyId={company} drivers={context?.drivers||[]} depots={context?.depot_records||[]} onClose={()=>setHandoverVehicle(null)} onChangeVehicle={()=>{setHandoverVehicle(null);setSelection(true);}} onCompleted={async()=>{setHandoverVehicle(null);await scope.refresh();await load();onChanged?.();}}/>}
 {detail&&<Dialog subtitle={formSubtitle(lang, 'handover')} size="xl" title={`${t('Primopredaje')} #${detail.handover.id} · ${detail.handover.plate}`} icon={ClipboardCheck} closeLabel={t('Zatvori')} closeDisabled={busy} onClose={()=>setDetail(null)} footer={context?.can_manage&&detail.handover.review_status==='pending'?<><Button variant="outline" disabled={busy||(detail.handover.has_damage&&!linkedCase)} onClick={()=>void run(()=>review('clear'))}>{t('Potvrdi bez nove štete')}</Button><Button disabled={busy||!description.trim()} onClick={()=>void run(()=>review('damage'))}>{t('Prijavi štetu i završi kontrolu')}</Button></>:undefined}>
 {scope.error&&<Notice tone="bad">{scope.error}</Notice>}<div className="grid gap-4 md:grid-cols-2">{[['Prethodno stanje',detail.previous,detail.previous_files,detail.previous_legacy_photos],['Trenutno stanje',detail.handover,detail.files,detail.legacy_photos]].map(([label,h,files,legacy]:any)=><div key={label}><h3 className="mb-2 font-bold">{t(label)}</h3>{h?<><p className="text-sm">{new Date(h.effective_at).toLocaleString()} · {h.mileage_km} km · {h.fuel_level_percent}%</p><p className="my-2 whitespace-pre-wrap text-sm">{h.notes}</p><div className="grid grid-cols-2 gap-2">{(files||[]).map((f:FleetRow)=><Photo key={`f${f.id}`} company={company} file={f}/>)}{(legacy||[]).map((f:FleetRow)=><Photo key={`l${f.id}`} company={company} file={f} legacy/>)}</div></>:<p>{t('Nema zapisa.')}</p>}</div>)}</div>
 <div className="mt-4 space-y-2">{detail.damages?.map((d:FleetRow)=><button key={d.id} className="block text-sm font-bold text-primary underline" onClick={()=>void run(()=>openDamage(d.id))}>#{d.id} · {d.description} · {d.status}</button>)}{context?.can_manage&&detail.handover.review_status==='pending'&&<><label className="grid gap-1 text-sm">{t('Poveži postojeću štetu')}<select className={field} value={linkedCase} onChange={e=>setLinkedCase(e.target.value)}><option value="">—</option>{detail.damages?.map((d:FleetRow)=><option key={d.id} value={d.id}>#{d.id} · {d.description}</option>)}</select></label><label className="grid gap-1 text-sm">{t('Opis štete')}<textarea className={field} value={description} onChange={e=>setDescription(e.target.value)}/></label><label className="flex gap-2 text-sm"><input type="checkbox" checked={block} onChange={e=>setBlock(e.target.checked)}/>{t('Blokiraj vozilo za vožnju')}</label></>}</div></Dialog>}
 {damage&&<DamageDialog lang={lang} company={company} value={damage} busy={busy} error={scope.error} onClose={()=>setDamage(null)} onSave={d=>void run(async()=>{await api.fleetOperations.send(company,`damages/${d.id}`,d,'PATCH');await openDamage(d.id);})} onUpload={files=>void run(async()=>{const form=new FormData();files.forEach(f=>form.append('files[]',f));await api.fleetOperations.send(company,`damages/${damage.damage.id}/files`,form);await openDamage(damage.damage.id);})}/>}
 </section>;
}

function DamageDialog({lang,company,value,busy,error,onClose,onSave,onUpload}:{lang:Language;company:number;value:FleetRow;busy:boolean;error:string;onClose:()=>void;onSave:(d:FleetRow)=>void;onUpload:(files:File[])=>void}){
 const t=fleetCopy(lang),[d,setD]=useState<FleetRow>(value.damage);
  const recovery37=useFormRecovery({module:"maintenance",formKey:"DamageDialog",recordKey:String(value.id),companyId:company||undefined,submitPaths:[`^/fleet-operations/${company}/damages/[^/]+$`]},{d},recovered=>{setD((previous:any)=>restoreFormValue(previous,recovered.d));},{active:true,scopeReady:!!(company)});
useEffect(()=>setD(value.damage),[value]);
 const detail=(key:string,value:string)=>setD({...d,details:{...d.details,[key]:value}});
 return <Dialog subtitle={formSubtitle(lang, 'damage')} size="xl" title={`${t('Štete')} #${d.id}`} closeLabel={t('Zatvori')} closeDisabled={busy} onClose={onClose} footer={<Button disabled={busy||!d.description?.trim()||(d.status==='closed'&&!d.details?.resolution?.trim())} onClick={()=>onSave(d)}>{t('Sačuvaj')}</Button>}>
 {error&&<Notice tone="bad">{error}</Notice>}<div className="grid gap-3 md:grid-cols-2"><label className="grid gap-1 text-sm">{t('Status')}<select className={field} value={d.status} onChange={e=>setD({...d,status:e.target.value})}>{[['reported','Prijavljeno'],['in_progress','U obradi'],['closed','Zatvoreno']].map(([k,l])=><option key={k} value={k}>{t(l)}</option>)}</select></label><label className="grid gap-1 text-sm">{t('Štete')}<select className={field} value={d.kind} onChange={e=>setD({...d,kind:e.target.value})}><option value="internal">{t('Interni slučaj')}</option><option value="accident">{t('Nezgoda')}</option></select></label><label className="grid gap-1 text-sm md:col-span-2">{t('Opis štete')}<textarea className={field} value={d.description} onChange={e=>setD({...d,description:e.target.value})}/></label>{[['police_case','Broj policijskog predmeta'],['insurance_case','Broj predmeta osiguranja'],['driver_statement','Izjava vozača'],['participants','Učesnici i njihova vozila'],['contacts','Kontakti vozača, policije i učesnika'],['third_party_property','Oštećena tuđa imovina'],['consequences','Odluka firme i posljedice'],['resolution','Rješenje slučaja']].map(([key,label])=><label className="grid gap-1 text-sm" key={key}>{t(label)}<textarea className={field} value={d.details?.[key]||''} onChange={e=>detail(key,e.target.value)}/></label>)}<label className="grid gap-1 text-sm">{t('Trošak')}<input type="number" min="0" step="0.01" className={field} value={d.details?.cost??''} onChange={e=>detail('cost',e.target.value)}/></label><label className="grid gap-1 text-sm">{t('Valuta')}<select className={field} value={d.details?.currency||'EUR'} onChange={e=>detail('currency',e.target.value)}>{['EUR','BAM','USD','GBP'].map(x=><option key={x}>{x}</option>)}</select></label></div>
 <h3 className="mt-4 font-bold">{t('Dokumenti i fotografije')}</h3><input aria-label={t('Dodaj dokumente')} className="my-3 text-sm" type="file" multiple disabled={busy} accept=".pdf,.jpg,.jpeg,.png,.webp,.heic,.heif,.doc,.docx,.xls,.xlsx,.txt" onChange={e=>{const f=Array.from(e.target.files||[]);e.target.value='';if(f.length)onUpload(f);}}/><div className="flex flex-wrap gap-2">{value.files.map((f:FleetRow)=><Button key={f.id} size="sm" variant="outline" onClick={()=>void openFleetFile(company,f).catch(e=>alert(e.message))}>{f.name}</Button>)}</div><div className="mt-3 grid grid-cols-3 gap-2">{(value.handover_files||[]).map((f:FleetRow)=><Photo key={`h${f.id}`} company={company} file={f}/>)}{(value.legacy_photos||[]).map((f:FleetRow)=><Photo key={`l${f.id}`} company={company} file={f} legacy/>)}</div><details className="mt-4 text-sm"><summary className="cursor-pointer font-bold">{t('Historija promjena')}</summary>{value.events.map((e:FleetRow)=><div key={e.id} className="mt-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-800"><p>{new Date(e.created_at).toLocaleString()} · {e.actor_name||e.actor_id} · {t(eventLabel[e.action]||e.action)}</p><p className="whitespace-pre-wrap break-words text-xs text-slate-500">{fleetEventText(e.details)}</p></div>)}</details></Dialog>;
}
