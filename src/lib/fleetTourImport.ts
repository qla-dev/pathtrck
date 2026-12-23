export function todayLocal(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
export function normalizeTourDate(value:unknown):string|null{
 if(value instanceof Date&&!Number.isNaN(value.getTime()))return `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;
 const s=String(value??'').trim();const iso=s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T].*)?$/);if (iso) {
   const day = iso[0].slice(0, 10);
   const parsed = new Date(day + 'T00:00:00Z');
   return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === day ? day : null;
 }
 const eu=s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\.?$/);if(eu){const result=`${eu[3]}-${eu[2].padStart(2,'0')}-${eu[1].padStart(2,'0')}`;const date=new Date(result+'T12:00:00');return !Number.isNaN(date.getTime())&&date.getDate()===Number(eu[1])&&date.getMonth()+1===Number(eu[2])?result:null;}
 return null;
}

const amazonColumns: Record<string, string> = {
  dsp: 'dsp', transporterid: 'transporter_id', fortschrittderroute: 'progress',
  zustelldiensttyp: 'service_type', dauerderstrecke: 'duration', allezielaktivitäten: 'activities',
  abgeschlossenestopps: 'completed_stops', nichtgestartetestopps: 'remaining_stops',
  lieferungeninsgesamt: 'deliveries', abholungeninsgesamt: 'pickups', abholungenanderstraße: 'roadside_pickups',
  zeitfenster: 'time_window', geplanteabfahrtszeit: 'departure', stoppsmitservices: 'service_stops',
  lqdgmassengewicht: 'bulk_weight',
};

export function amazonTourColumns(row: unknown[]) {
  const headers = row.map(value => String(value ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''));
  const id = headers.findIndex(value => value === 'routencode' || value === 'routecode');
  const driver = headers.findIndex(value => value === 'namedesfahrers' || value === 'drivername');
  const isAmazon = id >= 0 && headers.includes('dsp') && headers.includes('transporterid');
  return { isAmazon, id, driver, metadata: headers.map(value => amazonColumns[value] ?? '') };
}

export function amazonExportDate(filename: string): string | null {
  return normalizeTourDate(filename.match(/^Strecken_[^_]+_(\d{4}-\d{2}-\d{2})_/i)?.[1]);
}

export function tourImportRows(table:unknown[][],options:{idColumn:number|null;driverColumn:number|null;dateColumn:number|null;date:string;manual:string;source?:'amazon'}, t?: (key: string) => string){
 const rows:Array<{tour_code:string;driver_name?:string;source_data?:Record<string,string>}>=[],invalid:string[]=[];let skipped=0;
 const metadata = options.source === 'amazon' ? amazonTourColumns(table[0] ?? []).metadata : null;
 if(options.manual.trim()){options.manual.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).forEach(tour_code=>rows.push({tour_code}));}
 else if(options.idColumn===null)invalid.push(t?.('Odaberi kolonu sa šifrom ture.') ?? 'Select the Tour ID column.');
 else table.slice(1).forEach((row,index)=>{
  if(row.every(x=>String(x??'').trim()===''))return;
  if(options.dateColumn!==null){const date=normalizeTourDate(row[options.dateColumn]);if(!date){invalid.push(t ? `${t('Red')} ${index + 2} · ${t('Datum mora biti u formatu DD.MM.GGGG ili GGGG-MM-DD.')}` : `Row ${index+2}: unrecognized date; use YYYY-MM-DD or DD.MM.YYYY.`);return;}if(date!==options.date){skipped++;return;}}
  const source_data = metadata ? Object.fromEntries(metadata.flatMap((key, column) => {
    const value = String(row[column] ?? '').trim();
    return key && value ? [[key, value]] : [];
  })) : undefined;
  rows.push({
    tour_code: String(row[options.idColumn!] ?? '').trim(),
    ...(options.driverColumn !== null ? { driver_name: String(row[options.driverColumn] ?? '').trim() } : {}),
    ...(source_data ? { source_data } : {}),
  });
 });
 if(rows.length>3000)invalid.push(t?.('Odjednom možeš uvesti najviše 3000 tura.') ?? 'Maximum 3000 tours per import.');
 if(!rows.length&&!invalid.length)invalid.push(t?.('Za odabrani datum nema tura.') ?? 'No tours for the selected day.');
 return {rows,invalid,skipped};
}
