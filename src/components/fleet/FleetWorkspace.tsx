import { formSubtitle } from '../../lib/formSubtitles';
import {useFormRecovery,restoreFormValue} from '../../hooks/useFormRecovery';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Building2, Pencil } from 'lucide-react';
import type { Language } from '../../types';
import { api } from '../../services/api';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { FleetVehiclePanel } from './FleetVehiclePanel';
import { TableActionButton } from '../ui/TableActionButton';
import { RecordTable } from '../ui/RecordTable';
import { Dialog } from '../ui/Dialog';
import { InlineLoading } from '../ui/InlineDataState';
import { Notice } from '../ui/Notice';
import { RegisterVehicleModal } from '../modals/RegisterVehicleModal';
import { VehicleReturnModal } from '../tracking/VehicleReturnModal';
import { FleetOperationsPanel, type useFleetScope, type FleetRow } from './FleetOperationsPanel';
import { fleetCopy, fleetField as field, statusKey } from './fleetCopy';
import { FleetWorkflowAlerts } from './VehicleWorkflowPanel';
import { HandoverVehiclePicker } from './HandoverVehiclePicker';
import { VehicleDetailActions, VehicleDetailBody, VehicleDetailsDialog, VehicleDetailTabs } from './VehicleDetailsDialog';
import { VehicleStateActions } from './VehicleCommandCenter';


const states=['in_use','depot','maintenance','for_sale','sold','returned','stolen','active','available','idle'];

export type FleetOperationSection = 'handovers' | 'obligations' | 'damages' | 'depots';

type FleetWorkspaceProps = {
  lang: Language;
  scope: ReturnType<typeof useFleetScope>;
  section?: FleetOperationSection;
  depot: string;
  initialVehicle?: number;
  initialDamage?: number;
  initialAction?: 'depot';
  onActionConsumed?: () => void;
  detailTarget: { id: number; tab: string } | null;
  onOpenVehicle?: (id: number, tab: string) => void;
  onCloseVehicle?: () => void;
  onOpenLog: (section: 'handovers' | 'damages', vehicle: number) => void;
  onChanged: () => void;
  inlineVehicle?: {
    record: FleetRow;
    command: ReactNode;
    header: Pick<ComponentProps<typeof Card>, 'title' | 'subtitle' | 'headerAction'>;
    basics: ReactNode;
    renderSidebar: (operations: ReactNode) => ReactNode;
    actionsTarget: HTMLElement | null;
  };
};

// Operations and vehicle detail live inside FleetView, which owns the page and vehicle list.
export function FleetWorkspace({
  lang, scope, section, depot, initialVehicle, initialDamage, initialAction, onActionConsumed, detailTarget,
  onOpenVehicle, onCloseVehicle, onOpenLog, onChanged, inlineVehicle,
}: FleetWorkspaceProps) {
  const t = fleetCopy(lang);
  const { company, context, setError } = scope;
  const [detail, setDetail] = useState<FleetRow | null>(null);
  const [detailTab, setDetailTab] = useState(detailTarget?.tab || 'command');
  const detailTabBar = useRef<HTMLDivElement>(null);
  const [detailError, setDetailError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editVehicle, setEditVehicle] = useState<FleetRow | null>(null);
  const [handover, setHandover] = useState<FleetRow | null>(null);
  const [selectVehicle, setSelectVehicle] = useState(false);
  const [statusDraft, setStatusDraft] = useState<FleetRow | null>(null);
  const [depotDraft, setDepotDraft] = useState<FleetRow | null>(null);
  const [serviceDraft, setServiceDraft] = useState<FleetRow | null>(null);
  const vehicle = detailTarget && detail?.vehicle?.id === detailTarget.id ? detail.vehicle : null;

  const vehicleEdit = statusDraft ?? depotDraft;
  useFormRecovery({
    module: 'vehicles', formKey: 'status-depot', companyId: company || undefined,
    recordKey: vehicleEdit ? `${statusDraft ? 'status' : 'depot'}-${vehicleEdit.id}` : undefined,
    submitPaths: [`^/fleet-operations/${company}/${statusDraft ? 'vehicles' : 'vehicle-depots'}/${vehicleEdit?.id}$`],
  }, { statusDraft, depotDraft }, recovered => {
    if (statusDraft) setStatusDraft(previous => restoreVehicleDraft(previous, recovered.statusDraft));
    if (depotDraft) setDepotDraft(previous => restoreVehicleDraft(previous, recovered.depotDraft));
  }, { active: !!vehicleEdit, scopeReady: !!company && !!context });

  useFormRecovery({
    module: 'maintenance', formKey: 'FleetWorkspace', recordKey: String(serviceDraft?.id || 'new'),
    companyId: company || undefined, submitPaths: [`^/fleet-operations/${company}/vehicle-service/${serviceDraft?.id}$`],
  }, { serviceDraft }, recovered => {
    setServiceDraft(previous => restoreVehicleDraft(previous, recovered.serviceDraft));
  }, { active: !!serviceDraft, scopeReady: !!company && !!context });

  const detailId = detailTarget?.id;
  const requestedTab = detailTarget?.tab;
  const hasContext = Boolean(context);
  useEffect(() => {
    setDetailTab(requestedTab || 'command');
  }, [detailId, requestedTab]);
  useEffect(() => {
    setDetail(null);
    setDetailError('');
    if (!company || !hasContext || !detailId) return;
    const controller = new AbortController();
    api.fleetOperations.get(company, `vehicle-details/${detailId}`, { signal: controller.signal })
      .then(response => { if (!controller.signal.aborted) setDetail(response.data); })
      .catch(error => { if (!controller.signal.aborted) setDetailError(error.message); });
    return () => controller.abort();
  }, [company, hasContext, detailId]);

  const refreshDetail = async (id: number) => {
    await scope.refresh();
    const response = await api.fleetOperations.get(company, `vehicle-details/${id}`);
    setDetail(response.data);
    onChanged();
  };

  const run = async (action: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action();
      if (vehicle) await refreshDetail(vehicle.id);
      else {
        await scope.refresh();
        onChanged();
      }
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const can = (ability: string) => Boolean(context?.abilities?.includes(ability));
  const canAccessSection = section === 'handovers' ? context?.role !== 'workshop'
    : section === 'damages' ? can('damage')
    : section === 'depots' ? can('depots')
    : true;
  const contextVehicles = (context?.vehicles || []).filter((row: FleetRow) =>
    !depot || (depot === 'unassigned' ? !row.depot_id : String(row.depot_id) === depot),
  );
  const controlledScope = { ...scope, context: context ? { ...context, vehicles: contextVehicles } : null };
  const detailProps = vehicle && detail && {
    lang, company, context, detail, tab: detailTab, onTabChange: setDetailTab, can,
    onEdit: () => setEditVehicle(vehicle),
    onHandover: () => setHandover(vehicle),
    onStatus: () => setStatusDraft({ ...vehicle, reason: '' }),
    onDepot: () => setDepotDraft({ ...vehicle, reason: '' }),
    onService: () => setServiceDraft({ id: vehicle.id, next_service: vehicle.features?.next_service || '', reason: '' }),
    onOpenLog: (next: 'handovers' | 'damages') => onOpenLog(next, vehicle.id),
    onChanged: () => refreshDetail(vehicle.id),
    onListChanged: onChanged,
  };

  return (
    <div className={inlineVehicle ? 'contents' : 'space-y-3'}>
      {!inlineVehicle && scope.error && <Notice tone="bad">{scope.error}</Notice>}
      {section && !company && !scope.error && <Notice>{t('Nema pristupa floti.')}</Notice>}
      {section && company > 0 && !context && !scope.error && <InlineLoading label={t('Učitavanje…')} />}
      {section && context && !canAccessSection && <Notice>{t('Nema pristupa floti.')}</Notice>}
      {context && canAccessSection && (section === 'handovers' || section === 'damages') && (
        <FleetOperationsPanel
          key={`${section}:${depot}`}
          lang={lang}
          tab={section}
          scope={controlledScope}
          suppliedDepot={depot}
          initialVehicle={initialVehicle}
          initialDamage={initialDamage}
          onChanged={onChanged}
        />
      )}
      {section === 'obligations' && context && (
        <FleetWorkflowAlerts key={depot} company={company} depot={depot} lang={lang} onOpen={id => onOpenVehicle?.(id, 'workflow')} />
      )}
      {section === 'depots' && context && can('depots') && (
        <DepotSettings lang={lang} company={company} context={context} onChanged={scope.refresh}
          openCreate={initialAction === 'depot'} onOpenConsumed={onActionConsumed} />
      )}
      {inlineVehicle && (
        <>
          {inlineVehicle.actionsTarget && detailProps && createPortal(
            <VehicleStateActions lang={lang} can={can} onStatus={detailProps.onStatus} onDepot={detailProps.onDepot} toolbar />,
            inlineVehicle.actionsTarget,
          )}
          <FleetVehiclePanel lang={lang} header={inlineVehicle.header} command={inlineVehicle.command}
            navigation={{
              ref: detailTabBar, tab: detailTab,
              tabs: <VehicleDetailTabs vehicle={vehicle ?? inlineVehicle.record} lang={lang} tab={detailTab}
                onTabChange={setDetailTab} can={can} />,
            }}>
            {detailProps ? <VehicleDetailBody {...detailProps} basics={inlineVehicle.basics} /> : (
              <div className="p-4">
                {detailError || scope.error
                  ? <Notice tone="bad">{detailError || scope.error}</Notice>
                  : <InlineLoading label={t('Učitavanje…')} />}
              </div>
            )}
          </FleetVehiclePanel>
          {inlineVehicle.renderSidebar(detailProps && <VehicleDetailActions {...detailProps} compact onTabChange={tab => {
            setDetailTab(tab);
            detailTabBar.current?.scrollIntoView({ block: 'nearest' });
          }} />)}
        </>
      )}
      {!inlineVehicle && onCloseVehicle && detailTarget && detailError && (
        <Dialog subtitle={t('Vozila')} title={t('Pregled')} closeLabel={t('Zatvori')} onClose={onCloseVehicle}>
          <Notice tone="bad">{detailError}</Notice>
        </Dialog>
      )}
      {!inlineVehicle && onCloseVehicle && detailProps && (
        <VehicleDetailsDialog key={detailProps.detail.vehicle.id} {...detailProps} onClose={onCloseVehicle} />
      )}
      {editVehicle && (
        <RegisterVehicleModal open lang={lang} companyId={company} initialVehicle={editVehicle}
          onClose={() => setEditVehicle(null)} onCreated={() => { setEditVehicle(null); void run(async () => {}); }} />
      )}
      {selectVehicle && context && (
        <HandoverVehiclePicker company={company} context={context} vehicles={contextVehicles} lang={lang}
          onClose={() => setSelectVehicle(false)} onSelect={row => { setSelectVehicle(false); setHandover(row); }} />
      )}
      {handover && (
        <VehicleReturnModal open lang={lang} companyId={company} fleetContext={context || undefined}
          initialVehicle={handover} drivers={context?.drivers || []} depots={context?.depot_records || []}
          vehicleId={handover.id} vehicleName={handover.registration_number} onClose={() => setHandover(null)}
          onChangeVehicle={() => { setHandover(null); setSelectVehicle(true); }}
          onCompleted={() => { setHandover(null); void run(async () => {}); }} />
      )}
  {serviceDraft&&<Dialog subtitle={formSubtitle(lang, 'service')} title={t('Uredi servis')} closeLabel={t('Zatvori')} onClose={()=>setServiceDraft(null)} closeDisabled={busy} footer={<Button disabled={busy||!serviceDraft.reason.trim()} onClick={()=>void run(async()=>{await api.fleetOperations.send(company,`vehicle-service/${serviceDraft.id}`,serviceDraft,'PATCH');setServiceDraft(null);if(vehicle)await refreshDetail(vehicle.id);})}>{t('Sačuvaj')}</Button>}><div className="space-y-3">{scope.error&&<Notice tone="bad">{scope.error}</Notice>}<label className="grid gap-1 text-sm">{t('Sljedeći servis')}<input className={field} value={serviceDraft.next_service} onChange={e=>setServiceDraft({...serviceDraft,next_service:e.target.value})}/></label><textarea className={field} placeholder={t('Razlog promjene')} value={serviceDraft.reason} onChange={e=>setServiceDraft({...serviceDraft,reason:e.target.value})}/></div></Dialog>}
  {statusDraft&&<Dialog subtitle={formSubtitle(lang, 'status')} title={t('Promjena statusa')} closeLabel={t('Zatvori')} onClose={()=>setStatusDraft(null)} closeDisabled={busy} footer={<Button disabled={busy||!statusDraft.reason.trim()} onClick={()=>void run(async()=>{await api.fleetOperations.send(company,`vehicles/${statusDraft.id}`,{status:statusDraft.status,dispatch_blocked:!!statusDraft.dispatch_blocked,reason:statusDraft.reason},'PATCH');setStatusDraft(null);if(vehicle)await refreshDetail(vehicle.id);})}>{t('Sačuvaj')}</Button>}><div className="space-y-3">{scope.error&&<Notice tone="bad">{scope.error}</Notice>}<select className={field} value={statusDraft.status} onChange={e=>setStatusDraft({...statusDraft,status:e.target.value})}>{states.filter(s=>context?.role==='workshop'?['maintenance','depot'].includes(s):s!=='returned').map(s=><option key={s} value={s}>{t(statusKey[s]||s)}</option>)}</select><label className="flex gap-2 text-sm"><input type="checkbox" disabled={context?.role==='workshop'} checked={!!statusDraft.dispatch_blocked} onChange={e=>setStatusDraft({...statusDraft,dispatch_blocked:e.target.checked})}/>{t('Blokiraj vozilo za vožnju')}</label><textarea className={field} placeholder={t('Razlog promjene')} value={statusDraft.reason} onChange={e=>setStatusDraft({...statusDraft,reason:e.target.value})}/><p className="text-xs text-slate-500">{t('Za povrat rentanog vozila koristi primopredaju.')}</p></div></Dialog>}
  {depotDraft&&<Dialog subtitle={formSubtitle(lang, 'assignDepot')} title={t('Dodjela depoa')} closeLabel={t('Zatvori')} onClose={()=>setDepotDraft(null)} closeDisabled={busy} footer={<Button disabled={busy||!depotDraft.reason.trim()} onClick={()=>void run(async()=>{await api.fleetOperations.send(company,`vehicle-depots/${depotDraft.id}`,{home_depot_id:depotDraft.home_depot_id||null,depot_id:depotDraft.depot_id||null,reason:depotDraft.reason},'PATCH');setDepotDraft(null);if(vehicle)await refreshDetail(vehicle.id);})}>{t('Sačuvaj')}</Button>}><div className="space-y-3">{scope.error&&<Notice tone="bad">{scope.error}</Notice>}{['home_depot_id','depot_id'].map(key=><label className="grid gap-1 text-sm" key={key}>{t(key==='home_depot_id'?'Matični depo':'Trenutni depo')}<select className={field} value={depotDraft[key]||''} onChange={e=>setDepotDraft({...depotDraft,[key]:Number(e.target.value)||null})}><option value="">{t('Nerazvrstano')}</option>{context?.depot_records?.filter((d:FleetRow)=>d.active).map((d:FleetRow)=><option key={d.id} value={d.id}>{d.code} · {d.name}</option>)}</select></label>)}<textarea className={field} placeholder={t('Razlog promjene')} value={depotDraft.reason} onChange={e=>setDepotDraft({...depotDraft,reason:e.target.value})}/></div></Dialog>}
    </div>
  );
}

function restoreVehicleDraft(current: FleetRow | null, saved: FleetRow | null) {
  return current && saved && current.id === saved.id ? restoreFormValue(current, saved) : current;
}

function DepotSettings({lang,company,context,onChanged,openCreate,onOpenConsumed}:{lang:Language;company:number;context:FleetRow;onChanged:()=>Promise<void>;openCreate?:boolean;onOpenConsumed?:()=>void}) {
 const t=fleetCopy(lang),[draft,setDraft]=useState<FleetRow|null>(null),[permission,setPermission]=useState<FleetRow|null>(null),[members,setMembers]=useState<FleetRow[]>([]),[scopes,setScopes]=useState<FleetRow[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  useFormRecovery({
    module: 'vehicles', formKey: 'depot-form', recordKey: String(draft?.id ?? 'create'), companyId: company || undefined,
    submitPaths: [`^/fleet-operations/${company}/depots${draft?.id ? '/' + draft.id : ''}$`],
  }, { draft }, recovered => {
    setDraft(previous => restoreVehicleDraft(previous, recovered.draft));
  }, { active: !!draft, scopeReady: !!company });

 useEffect(()=>{let live=true;api.fleetOperations.get(company,'permissions').then(r=>{if(live){setMembers(r.data.members);setScopes(r.data.scopes);}}).catch(e=>{if(live)setError(e.message);});return()=>{live=false;};},[company]);
 useEffect(()=>{if(openCreate){setDraft({code:'',name:'',city:'',address:'',active:true});onOpenConsumed?.();}},[openCreate]);
 const run=async(fn:()=>Promise<unknown>)=>{setBusy(true);setError('');try{await fn();await onChanged();const r=await api.fleetOperations.get(company,'permissions');setScopes(r.data.scopes);}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 const ids=(v:unknown):number[]=>Array.isArray(v)?v:typeof v==='string'?JSON.parse(v):[];
 return <div className="space-y-3">{error&&<Notice tone="bad">{error}</Notice>}<div className="flex gap-2"><Button onClick={()=>setDraft({code:'',name:'',city:'',address:'',active:true})}><Building2 className="mr-2 h-4 w-4"/>{t('Dodaj depo')}</Button><Button variant="outline" onClick={()=>setPermission({user_id:'',fleet_role:'dispatcher',all_depots:false,depot_ids:[],vehicle_ids:[]})}>{t('Dodijeli pristup')}</Button></div>
   <Card className="shadow-none" contentClassName="p-0">
     <RecordTable<FleetRow> rows={context.depot_records ?? []} empty={t('Nema zapisa.')} columns={[
       { key: 'code', header: t('Kod') },
       { key: 'name', header: t('Depo i grad') },
       { key: 'city', header: t('Grad') },
       { key: 'active', header: t('Status'), render: d => t(d.active ? 'Aktivan' : 'Neaktivan') },
       { key: 'actions', header: t('Akcije'), align: 'right', render: d => (
         <TableActionButton icon={Pencil} label={t('Uredi')} onClick={() => setDraft({ ...d, active: !!d.active })} />
       ) },
     ]} />
   </Card>
   <Card className="shadow-none" contentClassName="p-0">
     <RecordTable rows={scopes} empty={t('Nema zapisa.')} columns={[
       { key: 'user_id', header: t('Član tima'), render: s => members.find(m => m.id === s.user_id)?.name || s.user_id },
       { key: 'fleet_role', header: t('Uloga'), render: s => t(s.fleet_role) },
       { key: 'scope', header: t('Obuhvat'), render: s => s.fleet_role === 'workshop'
         ? ids(s.vehicle_ids).map(id => context.vehicles.find((v: FleetRow) => v.id === id)?.registration_number || id).join(', ')
         : s.all_depots ? t('Svi depoi') : ids(s.depot_ids).map(id => context.depot_records.find((d: FleetRow) => d.id === id)?.name || id).join(', ') || t('Bez pristupa') },
       { key: 'actions', header: t('Akcije'), align: 'right', render: s => (
         <TableActionButton icon={Pencil} label={t('Uredi')} onClick={() => setPermission({
           ...s, all_depots: !!s.all_depots, depot_ids: ids(s.depot_ids), vehicle_ids: ids(s.vehicle_ids),
         })} />
       ) },
     ]} />
   </Card>
 {draft&&<Dialog subtitle={formSubtitle(lang, 'depot')} title={t(draft.id?'Uredi depo':'Dodaj depo')} closeLabel={t('Zatvori')} onClose={()=>setDraft(null)} closeDisabled={busy} footer={<Button disabled={busy||!draft.code.trim()||!draft.name.trim()} onClick={()=>void run(async()=>{await api.fleetOperations.send(company,draft.id?`depots/${draft.id}`:'depots',draft,draft.id?'PATCH':'POST');setDraft(null);})}>{t('Sačuvaj')}</Button>}><div className="space-y-3">{error&&<Notice tone="bad">{error}</Notice>}{[['code','Kod'],['name','Naziv'],['city','Grad'],['address','Adresa']].map(([key,label])=><label className="grid gap-1 text-sm" key={key}>{t(label)}<input className={field} value={draft[key]||''} onChange={e=>setDraft({...draft,[key]:e.target.value})}/></label>)}<label className="flex gap-2"><input type="checkbox" checked={draft.active} onChange={e=>setDraft({...draft,active:e.target.checked})}/>{t('Aktivan')}</label></div></Dialog>}
 {permission&&<Dialog subtitle={formSubtitle(lang, 'depotAccess')} title={t('Dodijeli pristup')} closeLabel={t('Zatvori')} onClose={()=>setPermission(null)} closeDisabled={busy} footer={<Button disabled={busy||!permission.user_id} onClick={()=>void run(async()=>{await api.fleetOperations.send(company,`permissions/${permission.user_id}`,permission,'PUT');setPermission(null);})}>{t('Sačuvaj')}</Button>}><div className="space-y-3">{error&&<Notice tone="bad">{error}</Notice>}<select className={field} aria-label={t('Član tima')} value={permission.user_id} onChange={e=>setPermission({...permission,user_id:Number(e.target.value)})}><option value="">{t('Član tima')}</option>{members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select><select className={field} value={permission.fleet_role} onChange={e=>setPermission({...permission,fleet_role:e.target.value})}>{['fleet_manager','depot_manager','dispatcher','workshop','driver'].map(role=><option value={role} key={role}>{t(role)}</option>)}</select>{permission.fleet_role!=='workshop'&&<label className="flex gap-2"><input type="checkbox" checked={permission.all_depots} onChange={e=>setPermission({...permission,all_depots:e.target.checked})}/>{t('Svi depoi')}</label>}<p className="text-xs text-slate-500">{t('Prazan izbor bez opcije svi depoi ukida pristup.')}</p>{(permission.fleet_role==='workshop'?context.vehicles:context.depot_records).map((item:FleetRow)=>{const key=permission.fleet_role==='workshop'?'vehicle_ids':'depot_ids';return <label className="flex gap-2 text-sm" key={item.id}><input type="checkbox" checked={permission[key].includes(item.id)} onChange={e=>setPermission({...permission,[key]:e.target.checked?[...permission[key],item.id]:permission[key].filter((id:number)=>id!==item.id)})}/>{item.registration_number||`${item.code} · ${item.name}`}</label>;})}</div></Dialog>}
 </div>;
}
