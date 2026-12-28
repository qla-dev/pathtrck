import { formSubtitle, type FormSubtitle } from '../../lib/formSubtitles';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Label, SectionCard, SelectField, TextareaField, TextField } from './AddWarehouseModal/fields';
import { Boxes, Building2, Ruler, Scale, Tags, type LucideIcon, ClipboardList, FileText, Plane, Ship, Truck } from 'lucide-react';
import type { Language } from '../../types';
import { api, ApiError } from '../../services/api';
import { Dialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { DocumentUploadField } from '../ui/DocumentUploadField';
import { ui } from '../../i18n';
import { WizardStepper } from '../ui/WizardStepper';
import { fleetCopy } from '../fleet/fleetCopy';
import { BODIES, RESOURCES, bodyOptions, categoryForMass, guidanceDocuments, numericFeatures, parseRegistryNumber, registryFeatures, registryLabel } from '../fleet/vehicleRegistry';
import {vehicleIdentityCatalog,vehicleModels} from '../fleet/vehicleIdentityCatalog';
import {VehicleIdentityChoice} from '../fleet/VehicleIdentityChoice';
import {IconSelect} from '../ui/IconSelect';
import {VehicleServiceDate} from '../fleet/VehicleServiceDate';

import {FUEL_TYPES,ISO_COUNTRY_CODES,fuelCode,tonnesToKg} from '../fleet/vehicleFormOptions';
import {useVehicleDraft} from '../../hooks/useVehicleDraft';

type Props={open:boolean;lang:Language;onClose:()=>void;onCreated:(vehicle:Record<string,unknown>)=>void;ownerUserId?:number;assignedDriverUserId?:number;companyId?:number;depotId?:number;initialVehicle?:Record<string,any>|null};
const DOCS=[['VEHICLE_REGISTRATION','Saobraćajna dozvola'],['TECHNICAL_INSPECTION','Tehnički pregled'],['OWNERSHIP_CERTIFICATE','Dokaz vlasništva'],['RENTAL_AGREEMENT','Ugovor o najmu'],['LEASING_AGREEMENT','Ugovor o leasingu'],['FINANCING_AGREEMENT','Ugovor o finansiranju'],['COMMUNITY_LICENCE','Licenca prijevoznika ili ovjerena kopija'],['ATP_CERTIFICATE','ATP dokaz'],['ADR_CERTIFICATE','ADR dokaz'],['OTHER_PERMIT','Druga dozvola ili dokaz']] as const;
const VARIANTS=[['standard','Standardna izvedba'],['mega','Mega'],['high_cube','High-cube'],['double_deck','Dvije utovarne etaže'],['coil_well','Korito za kolutove']];

export function RegisterVehicleModal(props:Props) { return props.open?<VehicleRegistration key={`${props.initialVehicle?.id||'new'}-${props.companyId||0}`} {...props}/>:null; }

function VehicleRegistration({lang,onClose,onCreated,ownerUserId,assignedDriverUserId,companyId,depotId,initialVehicle}:Props){
  const t=fleetCopy(lang),v=initialVehicle||{},editing=!!initialVehicle;
  const [mode,setMode]=useState(v.transport_type==='air'?'air':v.transport_type==='sea'?'sea':'road');
  const [f,setF]=useState<Record<string,any>>(()=>registryFeatures(v));
  const [identity,setIdentity]=useState({registration_number:String(v.registration_number||''),vin:String(v.vin||''),make:String(v.make||''),model:String(v.model||''),year:String(v.year||''),system_name:String(v.features?.system_name||''),ownership_type:String(v.ownership_type||'owned'),status:String(v.status||'available'),next_service:String(v.features?.next_service||''),fuel_type:String(v.features?.fuel_type||''),asset_type:String(v.vehicle_type||''),asset_body:String(v.features?.body_type||'')});
  const [payload,setPayload]=useState(v.capacity_kg==null?'':String(v.capacity_kg)),[volume,setVolume]=useState(v.capacity_m3==null?'':String(v.capacity_m3));
  const [depot,setDepot]=useState(String(depotId||v.depot_id||'')),[depots,setDepots]=useState<Record<string,any>[]>([]),[step,setStep]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [pending,setPending]=useState<{type:string;file:File}[]>([]),[existing,setExisting]=useState<Record<string,any>[]>([]),[saved,setSaved]=useState<Record<string,any>|null>(null);
  const savedRef=useRef<Record<string,any>|null>(null);
  const [lastService,setLastService]=useState(String(v.features?.last_service||''));
  const [masses,setMasses]=useState<Record<string,string>>(()=>Object.fromEntries(['gross_weight_kg','unladen_weight_kg','gross_combination_weight_kg'].map(k=>[k,v.features?.[k]==null?'':String(Number(v.features[k])/1000)])));
  const [draftNotice,setDraftNotice]=useState('');
  const draft=useVehicleDraft(companyId,true,{form:{mode,f,identity,payload,volume,depot,step,lastService,masses,savedVehicle:saved},pending},snapshot=>{
    const d=snapshot.form;
    if(d.mode)setMode(d.mode);if(d.f)setF(d.f);if(d.identity)setIdentity(d.identity);
    if(d.payload!==undefined)setPayload(d.payload);if(d.volume!==undefined)setVolume(d.volume);if(d.depot!==undefined)setDepot(d.depot);if(d.step!==undefined)setStep(d.step);if(d.lastService!==undefined)setLastService(d.lastService);setPending(snapshot.pending);
    if(d.masses)setMasses(d.masses);
    if(d.savedVehicle){savedRef.current=d.savedVehicle;setSaved(d.savedVehicle);}
    setDraftNotice(t('Nacrt je obnovljen. Nastavite unos ili obrišite nacrt.'));
  });
  const close=()=>{if(savedRef.current)onCreated(savedRef.current);else onClose();};
  useEffect(()=>{let live=true;if(companyId)api.fleetOperations.get(companyId,'context').then(r=>{if(live)setDepots(r.data.depot_records||[]);}).catch(()=>{});if(v.id)api.documents.list({vehicle_id:v.id}).then(r=>{if(live)setExisting(r.data);}).catch(()=>{});return()=>{live=false;};},[companyId,v.id]);
  const road=mode==='road',trailer=road&&['semi_trailer','trailer'].includes(f.resource_type),tractor=road&&f.resource_type==='tractor_unit',tank=road&&['tanker','silo'].includes(f.body_type_code),cargo=road&&!tractor;
  const change=(key:string,value:any)=>setF(previous=>({...previous,[key]:value}));
  const id=(key:keyof typeof identity,value:string)=>setIdentity(previous=>({...previous,[key]:value}));
  const locked = busy || !!saved || !draft.ready;
  const field = (label: string, children: ReactNode, required = false) => (
    <label className="block min-w-0"><Label required={required}>{t(label)}</Label>{children}</label>
  );
  const pickerField = (label: string, children: ReactNode) => (
    <div className="min-w-0"><Label>{t(label)}</Label>{children}</div>
  );
  const input = (key: keyof typeof identity, label: string, required = false) => field(label,
    <TextField value={identity[key]} required={required} disabled={locked} onChange={e => id(key, e.target.value)} />, required);
  const number = (key: string, label: string, unit: string) => field(`${t(label)}${unit ? ` (${unit})` : ''}`,
    <TextField inputMode="decimal" placeholder="—" value={f[key] ?? ''} disabled={locked} onChange={e => change(key, e.target.value)} />);
  const dropdown = (label: string, value: string, onChange: (value: string) => void, options: ReactNode) => pickerField(label,
    <SelectField aria-label={t(label)} value={value} disabled={locked} onChange={e => onChange(e.target.value)}>{options}</SelectField>);
  const select = (key: string, label: string, options: readonly (readonly string[])[], empty = true) =>
    dropdown(label, f[key] || '', value => change(key, value), [
      empty && <option key="unset" value="">{t('Nije potvrđeno')}</option>,
      ...options.map(([value, text]) => <option key={value} value={value}>{t(text)}</option>),
    ]);
  const section = (title: string, icon: LucideIcon, hint: FormSubtitle, children: ReactNode) => (
    <SectionCard icon={icon} title={t(title)} subtitle={formSubtitle(lang, hint)}>
      {children}
    </SectionCard>
  );
  const mass = (key: string, label: string) => field(`${t(label)} (t)`,
    <TextField inputMode="decimal" value={masses[key] ?? ''} placeholder="—" onChange={e => setMasses(old => ({ ...old, [key]: e.target.value }))} />);
  const serviceDate = (value: string, onChange: (value: string) => void, label: string) => (
    <VehicleServiceDate value={value} onChange={onChange} label={t(label)} clearLabel={t('Ukloni')} lang={lang} disabled={locked} />
  );
  const massKeys=['gross_weight_kg','unladen_weight_kg','gross_combination_weight_kg'];
  const choices=bodyOptions(f.resource_type);
  const identityCatalog=vehicleIdentityCatalog(mode,f.resource_type);
  const manufacturer=(make:string)=>setIdentity(previous=>({...previous,make,model:previous.make.trim().toLocaleLowerCase()===make.trim().toLocaleLowerCase()?previous.model:''}));
  let suggested='';try{const mass=f.resource_type==='semi_trailer'?parseRegistryNumber(f.category_mass_kg):(parseRegistryNumber(masses.gross_weight_kg)||0)*1000;if(mass)suggested=categoryForMass(mass,trailer);}catch{}

  function buildPayload(){
    if(!identity.registration_number.trim())throw new Error(t('Unesite registraciju ili identifikacijski kod.'));
    if(road&&(!RESOURCES.some(row=>row[0]===f.resource_type)||!choices.some(row=>row[0]===f.body_type_code)))throw new Error(t('Izaberite vrstu vozila i odgovarajuću nadgradnju.'));
    const features:Record<string,any>={...(v.features||{}),...f,system_name:identity.system_name.trim()||identity.registration_number.trim(),next_service:identity.next_service||null,last_service:lastService||null,fuel_type:fuelCode(identity.fuel_type)||null};
    numericFeatures.forEach(key=>{
      const n=massKeys.includes(key)?tonnesToKg(masses[key]):parseRegistryNumber(f[key],key.startsWith('temperature_'));if(n!==null&&(!key.startsWith('temperature_')&&n<=0||n>1000000))throw new Error(t('Provjerite unesene mase i dimenzije.'));
      if(['pallet_positions','compartments'].includes(key)&&n!==null&&!Number.isInteger(n))throw new Error(t('Unesite cijeli broj paletnih mjesta i komora.'));
      features[key]=n;
    });
    let capacity=parseRegistryNumber(payload),capacityVolume=parseRegistryNumber(volume);
    if(capacity!==null&&capacity<=0||capacityVolume!==null&&capacityVolume<=0)throw new Error(t('Kapacitet mora biti veći od nule.'));
    if(road){
      features.legal_category=f.legal_category||null;
      features.body_type=BODIES.find(row=>row[0]===f.body_type_code)?.[2]||'';
      features.vehicle_class=f.resource_type==='cargo_van'?'van':trailer?'trailer':'truck';features.configuration=f.axle_configuration||'';
      if(tractor){capacity=null;capacityVolume=null;features.body_type_code='none';features.body_type='No cargo body';['cargo_length_m','cargo_width_m','cargo_height_m','door_width_m','door_height_m','tank_capacity_l','loading_metres','pallet_positions'].forEach(k=>features[k]=null);}
      if(tank)['cargo_length_m','cargo_width_m','cargo_height_m','door_width_m','door_height_m','loading_metres','pallet_positions'].forEach(k=>features[k]=null);
      if(features.gross_weight_kg&&capacity!==null&&capacity>features.gross_weight_kg-(features.unladen_weight_kg||0))throw new Error(t('Nosivost prelazi dopuštenu razliku masa.'));
      if(suggested&&features.legal_category&&suggested!==features.legal_category)throw new Error(t('Masa i homologacijska kategorija nisu usklađene.'));
    } else {features.resource_type=null;features.legal_category=null;features.body_type_code=null;features.vehicle_class=mode==='air'?'aircraft':'ship';features.body_type=identity.asset_body;}
    const result:Record<string,any>={registration_number:identity.registration_number.trim(),vin:identity.vin||null,make:identity.make||null,model:identity.model||null,year:identity.year?parseRegistryNumber(identity.year):null,vehicle_type:road?f.resource_type:identity.asset_type|| (mode==='air'?'Cargo aircraft':'Cargo ship'),transport_type:mode,capacity_kg:capacity,capacity_m3:capacityVolume,ownership_type:identity.ownership_type,status:identity.status,features};
    if(!editing){if(ownerUserId)result.owner_user_id=ownerUserId;if(!trailer&&assignedDriverUserId)result.assigned_driver_user_id=assignedDriverUserId;if(companyId)result.company_id=companyId;result.depot_id=Number(depot)||null;result.home_depot_id=Number(depot)||null;}
    return result;
  }
  function continueForm(){try{buildPayload();setError('');setStep(1);}catch(e){setError(t((e as Error).message));}}
  async function save(){
    if(busy)return;setBusy(true);setError('');
    try{
      let record=savedRef.current;
      if(!record){const data=buildPayload();await draft.flush();const response=editing?await api.vehicles.update(String(v.id),data):await api.vehicles.create(data);record=response.data;savedRef.current=record;setSaved(record);}
      const failed:typeof pending=[];
      for(const item of pending){try{await api.documents.upload({vehicleId:record.id,type:item.type,file:item.file,name:item.file.name});}catch{failed.push(item);}}
      setPending(failed);
      if(failed.length){setError(t('Vozilo je sačuvano. Ponovite slanje preostalih dokumenata.'));return;}
      await draft.complete();onCreated(record);
    }catch(e){setError(e instanceof ApiError?`${e.message}${Object.values(e.errors||{}).flat().map(x=>` · ${x}`).join('')}`:(e as Error).message);}finally{setBusy(false);}
  }

  const title = t(editing ? 'Uredi vozilo' : 'Dodaj vozilo');
  const stepper = <WizardStepper current={step} label={title} steps={[
    { id: 0, icon: ClipboardList, label: t('Podaci o vozilu'), completed: step === 1,
      onSelect: step === 1 && !busy && !saved ? () => setStep(0) : undefined },
    { id: 1, icon: FileText, label: t('Dokumenti') },
  ]} />;

  return <Dialog size="xl" scrollBody bodyKey={step} stepper={stepper} icon={Truck} title={title} subtitle={t('Evidentirajte stvarno vozilo, njegove mase i teretni prostor.')} closeLabel={t('Zatvori')} onClose={close} closeDisabled={busy} footer={<><span className="mr-auto text-xs text-slate-400">{step+1} / 2 · {t(step?'Dokumenti':'Podaci o vozilu')}</span><Button variant="outline" disabled={busy||!!saved} onClick={()=>step?setStep(0):close()}>{t(step?'Prethodna':'Zatvori')}</Button>{!step?<Button disabled={!draft.ready} onClick={continueForm}>{t('Nastavi')}</Button>:<Button disabled={busy||!draft.ready} onClick={()=>void save()}>{t(busy?'Čuvanje…':saved?'Ponovi slanje dokumenata':'Sačuvaj vozilo')}</Button>}</>}>
    <div className="space-y-4">{!editing&&<div className="space-y-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"><div className="flex flex-wrap items-center gap-2"><b>{t('Nacrt vozila')}</b><span role="status">{draft.status||t('Učitavanje…')}</span><Button size="sm" variant="ghost" disabled={!draft.ready||busy} onClick={draft.retry}>{t('Ponovi')}</Button><Button size="sm" variant="ghost" disabled={!draft.ready||busy} onClick={()=>{if(window.confirm(t('Obrisati nacrt vozila?'))){setBusy(true);draft.discard().then(onClose).catch(e=>setError(e.message)).finally(()=>setBusy(false));}}}>{t('Obriši nacrt')}</Button></div>{draftNotice&&<p>{draftNotice}</p>}{draft.recovery&&<Button size="sm" variant="outline" disabled={busy} onClick={draft.restoreRecovery}>{t('Vrati nespremljene podatke s ovog uređaja')}</Button>}</div>}{error&&<Notice tone="bad">{error}</Notice>}{v.registry_warnings?.includes('capacity_review')&&<Notice tone="warn">{t('Raniji kapacitet je označen za ručnu provjeru. Vrijednost nije automatski ispravljena.')}</Notice>}
      {step===0?<fieldset disabled={locked} className="min-w-0 space-y-4">
        <div className="grid grid-cols-3 gap-2">{[['road','Cestovna vozila',Truck],['air','Zrakoplovi',Plane],['sea','Plovila',Ship]].map(([value,label,Icon]:any)=><button type="button" key={value} aria-pressed={mode===value} onClick={()=>setMode(value)} className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold ${mode===value?'border-primary bg-primary/5 text-primary':'border-slate-200 dark:border-slate-800'}`}><Icon className="h-4 w-4"/>{t(label)}</button>)}</div>
        <div className="grid gap-4 md:grid-cols-2">
          {section('Identitet vozila', Truck, 'identity', <div className="grid gap-3 sm:grid-cols-2">{input('registration_number','Registracija ili kod',true)}{input('vin','VIN')}{pickerField('Proizvođač',<VehicleIdentityChoice key={`${mode}-${f.resource_type||'all'}`} value={identity.make} onChange={manufacturer} options={Object.keys(identityCatalog)} label={t('Proizvođač')} lang={lang} disabled={locked}/>)}{pickerField('Model i izvedba',<VehicleIdentityChoice key={`${mode}-${f.resource_type||'all'}-${identity.make}`} value={identity.model} onChange={value=>id('model',value)} options={vehicleModels(identityCatalog,identity.make)} label={t('Model i izvedba')} lang={lang} disabled={locked}/>)}{input('year','Godina proizvodnje')}{input('system_name','Naziv u sistemu')}</div>)}
          {section('Vrsta i klasifikacija', Tags, 'classification', <div className="space-y-3">{road?<>
            {pickerField('Vrsta sredstva', (
              <SelectField icon={Truck} aria-label={t('Vrsta sredstva')} disabled={locked} value={f.resource_type}
                onChange={event => {
                  const type = event.target.value;
                  setF(previous => ({ ...previous, resource_type: type, body_type_code: type === 'tractor_unit' ? 'none' : '', legal_category: '', axle_configuration: '' }));
                }}>
                <option value="">{t('Izaberite vrstu')}</option>
                {RESOURCES.map(([value]) => <option key={value} value={value}>{registryLabel(lang, value)}</option>)}
              </SelectField>
            ))}
            {select('legal_category','Homologacijska kategorija',(trailer?['O1','O2','O3','O4']:['N1','N2','N3']).map(value=>[value,({N1:'N1 · do 3.500 kg',N2:'N2 · preko 3.500 do 12.000 kg',N3:'N3 · preko 12.000 kg',O1:'O1 · do 750 kg',O2:'O2 · preko 750 do 3.500 kg',O3:'O3 · preko 3.500 do 10.000 kg',O4:'O4 · preko 10.000 kg'} as Record<string,string>)[value]]))}
            <p className="text-[11px] text-slate-400">{t('Kategorija se potvrđuje iz dokumentacije; ukupna masa nije nosivost.')}{suggested&&<> {t('Prema unesenoj masi')}: {suggested}.</>}</p>
            {!tractor && pickerField('Nadgradnja', (
              <IconSelect icon={Boxes} ariaLabel={t('Nadgradnja')} disabled={locked} value={f.body_type_code}
                onChange={value => change('body_type_code', value)} placeholder={t('Izaberite nadgradnju')}
                options={[{ value: '', label: t('Izaberite nadgradnju'), icon: Boxes },
                  ...choices.map(([value]) => ({ value, label: registryLabel(lang, value), icon: Boxes }))]}
                searchable={choices.length > 8} searchPlaceholder={t('Izaberite ili pretražite')} />
            ))}
            {!tractor&&select('body_variant','Dodatna izvedba',VARIANTS,false)}
          </>:<>{input('asset_type','Vrsta sredstva')}{input('asset_body','Teretni prostor ili izvedba')}</>}</div>)}
          {road&&section('Mase vozila', Scale, 'mass', <div className="grid gap-3 sm:grid-cols-3">{mass('gross_weight_kg','Najveća dopuštena masa')}{mass('unladen_weight_kg','Masa vozila iz dokumentacije')}{mass('gross_combination_weight_kg','Najveća dopuštena masa skupa')}<div className="col-span-full">{field('Uslovi mase iz dokumentacije',<TextareaField maxLength={4000} value={f.mass_conditions||''} onChange={value=>change('mass_conditions',value)}/>)}</div><details className="col-span-full"><summary className="cursor-pointer text-xs text-slate-500">{t('Dodatne mase i nosivost (opcionalno)')}</summary><div className="mt-3 grid gap-3 sm:grid-cols-2">{f.resource_type==='semi_trailer'&&number('category_mass_kg','Masa za homologacijsku kategoriju','kg')}{!tractor&&field('Korisna nosivost (kg)',<TextField inputMode="decimal" value={payload} placeholder="—" onChange={e=>setPayload(e.target.value)}/>)}{!trailer&&number('max_towed_weight_kg','Dopuštena vučena masa','kg')}{tractor&&number('fifth_wheel_load_kg','Dopušteno opterećenje sedla','kg')}</div></details><p className="col-span-full text-[11px] text-slate-400">{t('Nosivost unesite za konkretnu izvedbu. Marka i model nisu dokaz dopuštene mase.')}</p></div>)}
          {section('Vanjske dimenzije i konfiguracija', Ruler, 'dimensions', <div className="grid gap-3 sm:grid-cols-3">{number('length_m','Dužina vozila','m')}{number('width_m','Širina vozila','m')}{number('height_m','Visina vozila','m')}{road&&select('axle_configuration','Osovine i pogon',(trailer?['2_axles','3_axles','4_axles','5_axles','6_axles']:['4x2','4x4','6x2','6x4','6x6','8x2','8x4','8x6','8x8']).map(value=>[value,value.replace('_axles',` ${t('osovine')}`)]))}{f.resource_type==='cargo_van'&&field('Oznaka međuosovinskog razmaka',<TextField value={f.wheelbase_variant} placeholder="L1, L2…" onChange={e=>change('wheelbase_variant',e.target.value)}/>)}{f.resource_type==='cargo_van'&&field('Oznaka visine krova',<TextField value={f.roof_variant} placeholder="H1, H2…" onChange={e=>change('roof_variant',e.target.value)}/>)}<p className="col-span-full text-[11px] text-slate-400">{t('Vanjske dimenzije služe 3D prikazu. L/H oznake zavise od proizvođača.')}</p></div>)}
          {(cargo||!road)&&section('Teretni kapacitet', Boxes, 'capacity', <div className="grid gap-3 sm:grid-cols-3">{!road&&field('Korisna nosivost (kg)',<TextField inputMode="decimal" value={payload} onChange={e=>setPayload(e.target.value)}/>)}{cargo&&!tank&&<>{number('cargo_length_m','Utovarna dužina','m')}{number('cargo_width_m','Utovarna širina','m')}{number('cargo_height_m','Utovarna visina','m')}{number('pallet_positions','Paletna mjesta','')}{number('loading_metres','Utovarni metri','LDM')}</>}{tank&&number('tank_capacity_l','Zapremina spremnika','l')}{field('Korisna zapremina (m³)',<TextField inputMode="decimal" value={volume} placeholder="—" onChange={e=>setVolume(e.target.value)}/>)}<p className="col-span-full text-[11px] text-slate-400">{t('Unutrašnje mjere i kapaciteti potvrđuju se za konkretno vozilo; ne preuzimaju se iz vanjskih dimenzija.')}</p></div>)}
          {section('Vlasništvo i operativni podaci', Building2, 'ownership', <div className="grid gap-3 sm:grid-cols-2">{pickerField('Vlasništvo',<SelectField aria-label={t('Vlasništvo')} disabled={locked} value={identity.ownership_type} onChange={e=>id('ownership_type',e.target.value)}>{[['owned','Vlastito'],['rented','Rentano'],['leasing','Leasing'],['financed','Finansirano'],['other','Ostalo']].map(([value,label])=><option key={value} value={value}>{t(label)}</option>)}</SelectField>)}{!editing&&pickerField('Depo',<SelectField aria-label={t('Depo')} disabled={locked} value={depot} onChange={e=>setDepot(e.target.value)}><option value="">{t('Nerazvrstano')}</option>{depots.filter(d=>d.active!==false).map(d=><option key={d.id} value={d.id}>{`${d.code} · ${d.name}`}</option>)}</SelectField>)}{serviceDate(identity.next_service,value=>id('next_service',value),'Sljedeći servis')}{serviceDate(lastService,setLastService,'Posljednji servis')}{pickerField('Gorivo ili pogon',<IconSelect disabled={locked} value={fuelCode(identity.fuel_type)} onChange={value=>id('fuel_type',value)} options={[{value:'',label:t('Nije potvrđeno'),icon:Truck},...FUEL_TYPES.map(([value,en,bs])=>({value,label:['bs','hr','sr'].includes(lang)?bs:en,icon:Truck})),...(!FUEL_TYPES.some(row=>row[0]===fuelCode(identity.fuel_type))&&identity.fuel_type?[{value:identity.fuel_type,label:identity.fuel_type,icon:Truck}]:[])]} placeholder={t('Izaberite ili pretražite')} icon={Truck} searchable ariaLabel={t('Gorivo ili pogon')}/>)}{!editing&&pickerField('Status',<SelectField aria-label={t('Status')} disabled={locked} value={identity.status} onChange={e=>id('status',e.target.value)}>{[['available','Raspoloživo'],['maintenance','U radionici'],['depot','Na depou ili parkingu']].map(([value,label])=><option key={value} value={value}>{t(label)}</option>)}</SelectField>)}</div>)}
        </div>
        {road&&<details className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800"><summary className="cursor-pointer text-sm font-bold">{t('Dodatna oprema i uslovi rada')}</summary><div className="mt-4 grid gap-3 sm:grid-cols-3">{!tractor&&number('door_width_m','Širina otvora vrata','m')}{!tractor&&number('door_height_m','Visina otvora vrata','m')}{number('tail_lift_capacity_kg','Nosivost utovarne rampe','kg')}{f.body_type_code==='refrigerated'&&<>{number('temperature_min_c','Najniža temperatura','°C')}{number('temperature_max_c','Najviša temperatura','°C')}{number('compartments','Komore','')}</>}{select('container_module','Kontejnerski modul',[['none','Bez kontejnera'],['20ft','20 ft'],['40ft','40 ft'],['40hc','40 HC'],['45ft','45 ft'],['other','Ostalo']])}{pickerField('Zemlja sjedišta prijevoznika (ISO)',<IconSelect disabled={locked} value={f.operation_country} onChange={value=>change('operation_country',value)} options={[{value:'',label:t('Nije potvrđeno'),icon:Truck},...ISO_COUNTRY_CODES.map(code=>({value:code,label:`${new Intl.DisplayNames([lang==='bs'?'hr':lang],{type:'region'}).of(code)} (${code})`,icon:Truck}))]} placeholder={t('Izaberite ili pretražite')} icon={Truck} searchable ariaLabel={t('Zemlja sjedišta prijevoznika (ISO)')}/>)}{select('operation_scope','Područje rada',[['domestic','Domaći prijevoz'],['international','Međunarodni prijevoz']])}{select('operation_kind','Vrsta operacije',[['own_account','Za vlastite potrebe'],['hire_reward','Prijevoz uz naknadu']])}{select('adr_applicability','Primjenjivost ADR dokaza',[['unknown','Za provjeru'],['yes','Primjenjivo'],['no','Nije primjenjivo']],false)}{select('atp_applicability','Primjenjivost ATP dokaza',[['unknown','Za provjeru'],['yes','Primjenjivo'],['no','Nije primjenjivo']],false)}<div className="col-span-full grid grid-cols-2 gap-2 sm:grid-cols-3">{[['ramp','Utovarna rampa'],['rear','Utovar straga'],['side','Bočni utovar'],['top','Gornji utovar'],['crane','Utovar dizalicom'],['ground','Prilaz s tla']].map(([code,label])=>{const selected=code==='ramp'?!!f.tail_lift:f.loading_methods.includes(code);return <button key={code} type="button" aria-pressed={selected} onClick={()=>code==='ramp'?change('tail_lift',!selected):change('loading_methods',selected?f.loading_methods.filter((x:string)=>x!==code):[...f.loading_methods,code])} className={`min-h-20 rounded-xl border p-3 text-sm font-semibold ${selected?'border-primary bg-primary/10 text-primary ring-1 ring-primary':'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900'}`}>{t(label)}</button>;})}</div></div></details>}
        {tractor&&<Notice>{t('Poluprikolicu evidentirajte zasebno. Povezivanje i historija dostupni su u detalju vozila.')}</Notice>}
      </fieldset>:<div className="space-y-4">
        <Notice>{t('Vozilo možete evidentirati i dok dokumentacija čeka pregled. Upload nije potvrda usklađenosti niti dozvola za operaciju.')}</Notice>
        {road&&<Notice tone="warn">{t('Licence i ADR/ATP dokazi zavise od zemlje, mase i vrste operacije. Provjerite primjenjivost; kombi nije automatski izuzet.')}<p className="mt-2 font-semibold">{t('Dokumenti za pregled')}: {guidanceDocuments({...f,gross_weight_kg:Number(masses.gross_weight_kg.replace(',','.'))*1000,gross_combination_weight_kg:Number(masses.gross_combination_weight_kg.replace(',','.'))*1000}).map(code=>t(DOCS.find(row=>row[0]===code)?.[1]||code)).join(', ')}</p>{(!f.operation_country||!f.operation_scope||!f.operation_kind)&&<p className="mt-1">{t('Dopunite zemlju i vrstu operacije za precizniji pregled potrebnih dozvola.')}</p>}</Notice>}
        <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800"><b>{identity.registration_number}</b> · {road?registryLabel(lang,f.resource_type):identity.asset_type} {f.legal_category&&`· ${f.legal_category}`}{road&&!tractor&&` · ${registryLabel(lang,f.body_type_code)}`}</div>
        <div className="grid gap-3 md:grid-cols-2">
          {DOCS.map(([type,label]) => {
            const queued = pending.filter(item => item.type === type);
            const savedFiles = existing.filter(doc => doc.type === type);
            return (
              <div key={type} className="min-w-0">
                <Label>{t(label)}</Label>
                <DocumentUploadField lang={lang} label={t(label)} multiple disabled={busy} accept=".pdf,.jpg,.jpeg,.png"
                  files={[
                    ...queued.map((item, index) => ({
                      id: 'pending-' + index, name: item.file.name, size: item.file.size,
                      remove: () => setPending(previous => previous.filter(row => row !== item)),
                    })),
                    ...savedFiles.map(doc => ({
                      id: doc.id, name: doc.name, size: doc.size_bytes,
                      open: () => void api.documents.open(doc.id, doc.name, true),
                    })),
                  ]}
                  onFiles={files => setPending(previous => [...previous, ...files.map(file => ({file, type}))])}>
                  {ui(lang, 'driverVerification.dropHere', 'Drop a file or click to browse')}
                </DocumentUploadField>
              </div>
            );
          })}
        </div>
      </div>}
    </div>
  </Dialog>;
}
