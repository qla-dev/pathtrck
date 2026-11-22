import { useState } from 'react';
import type { Language } from '../../types';
import { api } from '../../services/api';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { RecordTable } from '../ui/RecordTable';
import { fleetCopy, fleetField as field } from './fleetCopy';
import type { FleetRow } from './FleetOperationsPanel';
import { amazonExportDate, amazonTourColumns, tourImportRows, todayLocal } from '../../lib/fleetTourImport';

export function TourImport({lang,company,depots,onClose,onImported}:{lang:Language;company:number;depots:FleetRow[];onClose:()=>void;onImported:(date:string)=>Promise<void>}){
 const t=fleetCopy(lang),[date,setDate]=useState(todayLocal()),[depot,setDepot]=useState(''),[partner,setPartner]=useState(''),[source,setSource]=useState(''),[manual,setManual]=useState(''),[sheets,setSheets]=useState<Record<string,unknown[][]>>({}),[sheet,setSheet]=useState(''),[idCol,setIdCol]=useState(''),[driverCol,setDriverCol]=useState(''),[dateCol,setDateCol]=useState(''),[preview,setPreview]=useState<FleetRow|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const table=sheets[sheet]||[],headers=(table[0]||[]).map((x,i)=>`${i+1}: ${String(x??'')}`);
 const selectSheet=(name:string,result:Record<string,unknown[][]>,filename?:string)=>{
   const values=result[name]?.[0]??[];
   const amazon=amazonTourColumns(values);
   setSheet(name);
   if(amazon.isAmazon){
     setSource('amazon');setPartner('Amazon');setIdCol(String(amazon.id));
     setDriverCol(amazon.driver<0?'':String(amazon.driver));setDateCol('');
     const exportDate=filename&&amazonExportDate(filename);
     if(exportDate)setDate(exportDate);
     const station = filename?.match(/^Strecken_([^_]+)_/i)?.[1];
     const match = station && depots.find(depot => depot.active && depot.code.toLowerCase() === station.toLowerCase());
     if (match) setDepot(String(match.id));
     return;
   }
   setSource('');
   const columns=values.map(x=>String(x).toLowerCase().replace(/[\s_-]/g,''));
   const id=columns.findIndex(x=>['tourid','tour','routeid','routecode','tourcode','id'].includes(x));
   const driver=columns.findIndex(x=>/driver|fahrer|voza/.test(x));
   const day=columns.findIndex(x=>/date|datum|day/.test(x));
   setIdCol(id<0?'':String(id));setDriverCol(driver<0?'':String(driver));setDateCol(day<0?'':String(day));
   try{
     const saved=JSON.parse(localStorage.getItem(`fleet-import-${company}-${partner}`)||'null');
     if(saved&&JSON.stringify(saved.headers)===JSON.stringify(values)){setIdCol(saved.idCol);setDriverCol(saved.driverCol);setDateCol(saved.dateCol);}
   }catch{}
 };
 const reset=()=>{setPreview(null);setError('');};
 const read=async(file:File)=>{reset();if(file.size>20*1024*1024){setError('Maximum 20 MB.');return;}setBusy(true);try{const XLSX=await import('xlsx');const book=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:true});const result:Record<string,unknown[][]>={};book.SheetNames.forEach(name=>{result[name]=XLSX.utils.sheet_to_json(book.Sheets[name],{header:1,defval:'',raw:false});const range=XLSX.utils.decode_range(book.Sheets[name]['!ref']||'A1');for(let r=range.s.r;r<=range.e.r;r++)for(let c=range.s.c;c<=range.e.c;c++){const value=book.Sheets[name][XLSX.utils.encode_cell({r,c})]?.v;if(value instanceof Date&&result[name][r-range.s.r])result[name][r-range.s.r][c]=`${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;}});setSheets(result);setManual('');
 const amazonSheet=book.SheetNames.find(name=>amazonTourColumns(result[name]?.[0]??[]).isAmazon);
 const name=amazonSheet??book.SheetNames[0];
 if(!name)throw new Error('No worksheet found.');
 selectSheet(name,result,file.name);
 }catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const recognize=async()=>{setBusy(true);reset();try{const r=await api.fleetOperations.send(company,'import-mapping',{partner:partner.trim(),headers:(table[0]||[]).map(x=>String(x??'').slice(0,255)),sample:table.slice(1,6).map(row=>row.map(x=>String(x??'').slice(0,255))),recognize:true});if(r.data){setIdCol(r.data.id_column===null?'':String(r.data.id_column));setDriverCol(r.data.driver_column===null?'':String(r.data.driver_column));setDateCol(r.data.date_column===null?'':String(r.data.date_column));}}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 const submit=async(confirm:boolean)=>{setBusy(true);setError('');try{const parsed=tourImportRows(table,{idColumn:idCol===''?null:Number(idCol),driverColumn:driverCol===''?null:Number(driverCol),dateColumn:dateCol===''?null:Number(dateCol),date,manual,source:source==='amazon'?'amazon':undefined});if(parsed.invalid.length){setError(parsed.invalid.join('\n'));setPreview(null);return;}const r=await api.fleetOperations.send(company,'tours/import',{service_date:date,depot_id:Number(depot),depot_name:depots.find(d=>String(d.id)===depot)?.name||'',partner:partner.trim(),rows:parsed.rows,source:source||undefined,confirm});setPreview({...r.data,skipped:parsed.skipped});if(confirm){if(!source&&table.length&&idCol!=='')await api.fleetOperations.send(company,'import-mapping',{partner:partner.trim(),headers:(table[0]||[]).map(x=>String(x??'').slice(0,255)),mapping:{id_column:Number(idCol),driver_column:driverCol===''?null:Number(driverCol),date_column:dateCol===''?null:Number(dateCol)}}).catch(()=>{});try{localStorage.setItem(`fleet-import-${company}-${partner}`,JSON.stringify({headers:table[0],idCol,driverCol,dateCol}));}catch{}await onImported(date);}}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}};
 return <Dialog size="xl" title={t('Dodaj ili uvezi ture')} closeLabel={t('Zatvori')} closeDisabled={busy} onClose={onClose} footer={<><Button variant="outline" disabled={busy||!date||!depot.trim()||!partner.trim()||(!manual.trim()&&idCol==='')||(source==='amazon'&&!amazonTourColumns(table[0]??[]).isAmazon)} onClick={()=>void submit(false)}>{t('Provjeri uvoz')}</Button><Button disabled={busy||!preview?.valid?.length} onClick={()=>void submit(true)}>{t('Potvrdi uvoz')}</Button></>}>
 {error&&<Notice tone="bad"><span className="whitespace-pre-wrap">{error}</span></Notice>}<div className="grid gap-3 sm:grid-cols-3">{[['Datum',date,(v:string)=>setDate(v),'date'],['Depo i grad',depot,(v:string)=>setDepot(v),'text'],['Partner',partner,(v:string)=>setPartner(v),'text']].map(([label,value,setter,type]:any)=><label key={label} className="grid gap-1 text-sm">{t(label)}{label==='Depo i grad'?<select className={field} value={depot} onChange={e=>{setDepot(e.target.value);reset();}}><option value="">{t('Izaberi depo')}</option>{depots.filter(d=>d.active).map(d=><option key={d.id} value={d.id}>{d.code} · {d.name}</option>)}</select>:<input className={field} type={type} value={value} onChange={e=>{setter(e.target.value);reset();}}/>}</label>)}</div><label className="my-3 grid max-w-xs gap-1 text-sm">{t('Izvor uvoza')}
 <select className={field} value={source} onChange={e=>{setSource(e.target.value);if(e.target.value==='amazon')setPartner('Amazon');if(table.length&&e.target.value==='amazon')selectSheet(sheet,sheets);reset();}}>
   <option value="">{t('Datoteka ili ru?ni unos')}</option><option value="amazon">Amazon DSP</option>
 </select></label>
 <p className="my-3 text-sm text-slate-500">{t('Provjeri datum, depo i partnera prije potvrde.')}</p><label className="grid gap-1 text-sm">{t('Uvezi datoteku')}<input type="file" accept=".xlsx,.xls,.csv,.tsv" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)void read(f);}}/></label>
 {!!Object.keys(sheets).length&&<div className="my-3 grid gap-2 sm:grid-cols-4"><select aria-label="Sheet" className={field} value={sheet} onChange={e=>{selectSheet(e.target.value,sheets);reset();}}>{Object.keys(sheets).map(s=><option key={s}>{s}</option>)}</select>{[['Kolona ID ture',idCol,setIdCol],['Kolona vozača',driverCol,setDriverCol],['Datum',dateCol,setDateCol]].map(([label,value,setter]:any)=><label key={label} className="grid gap-1 text-xs">{t(label)}<select className={field} value={value} onChange={e=>{setter(e.target.value);reset();}}><option value="">—</option>{headers.map((h,i)=><option key={i} value={i}>{h}</option>)}</select></label>)}<Button variant="outline" disabled={busy||!partner.trim()} onClick={()=>void recognize()}>LenaAI · {t('Prepoznaj kolone')}</Button></div>}
 <label className="my-3 grid gap-1 text-sm">{t('Ručni unos ID-eva, jedan po redu')}<textarea rows={5} className={field} value={manual} onChange={e=>{setManual(e.target.value);if(e.target.value){setSheets({});setSource('');}reset();}}/></label>
 {preview&&<div className="space-y-3"><Notice tone="info">{t('Spremno za uvoz')}: {preview.valid.length} · {t('Duplikati')}: {preview.duplicates.length} · {t('Neispravni redovi')}: {preview.invalid.length}{preview.skipped?` · ${preview.skipped} other dates`:''}</Notice><RecordTable dense rows={preview.valid} empty={t('Nema zapisa.')} rowKey={r=>r.tour_code} columns={[
 {key:'tour_code',header:t('ID ture')},
 {key:'driver_name',header:t('Prijedlog vozača')},
 ...(source==='amazon'?[{key:'progress',header:t('Napredak rute'),render:(r:FleetRow)=>r.source_data?.progress},
 {key:'departure',header:t('Planirani polazak'),render:(r:FleetRow)=>r.source_data?.departure}]:[]),
 ]}/>{preview.invalid.map((r:FleetRow,i:number)=><Notice key={i} tone="warn">{r.row}: {r.reason}</Notice>)}{preview.duplicates.map((r:FleetRow,i:number)=><p key={i} className="text-xs text-slate-500">{t('Duplikati')}: {r.row} · {r.tour_code}</p>)}</div>}
 </Dialog>;
}
