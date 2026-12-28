import { useId } from 'react';
import { cargoUnit, type CargoView, type LoadDistribution } from './loadDistribution';
import { vehicleModelSpec, type VehicleModelData } from './vehicleModelSpec';

type VehicleShape = 'van' | 'truck' | 'tractor' | 'trailer' | 'tanker' | 'car' | 'bus' | 'unknown';

/** Share registered body data with 3D. The series only styles the cab. */
export function vehicleShape(vehicle: VehicleModelData): VehicleShape {
  const s=vehicleModelSpec(vehicle);
  if(s.trailerAsset)return 'trailer';
  if(s.body==='van'||s.body==='tractor'||s.body==='bus'||s.body==='car')return s.body;
  if(vehicle.features?.resource_type){
    if(['tanker','silo'].includes(s.body))return 'tanker';
    return 'truck';
  }
  const category = `${vehicle.features?.vehicle_class || ''} ${vehicle.vehicle_type || ''}`.toLowerCase();
  const body = String(vehicle.features?.body_type || '').toLowerCase();
  if (/tanker|cistern/.test(body)) return 'tanker';
  if (/trailer|prikolic/.test(category)) return 'trailer';
  if (/tractor|teglja/.test(category)) return 'tractor';
  if (/bus|autobus/.test(category)) return 'bus';
  if (/passenger|car\b|automobil/.test(category)) return 'car';
  if (/truck|kamion|van|kombi/.test(category)) return 'truck';
  return 'unknown';
}

export function VehicleIllustration({ vehicle, label, compact = false, coupled = false, simplified=false, cargoView='solid', distribution }: {
  vehicle: VehicleModelData;
  label: string;
  compact?: boolean;
  coupled?: boolean;
  simplified?: boolean;
  cargoView?: CargoView;
  distribution?: LoadDistribution;
}) {
  const id = useId().replace(/:/g, '');
  const shape = vehicleShape(vehicle);
  const spec=vehicleModelSpec(vehicle,simplified),body=spec.body,p=spec.series.cab;
  const van = shape === 'van' || shape === 'bus' || shape === 'car';
  const trailer = shape === 'trailer';
  const tractor = shape === 'tractor';
  const flatbed = body==='flatbed'||body==='carrier';
  const bodyEnd=trailer?386:293,bodyWidth=bodyEnd-42;
  const reveal = !!distribution && cargoView !== 'solid';
  if (distribution && tractor && !coupled) {
    const unit = cargoUnit(vehicle, spec);
    // Keep the tractor in place while only its attached trailer animates.
    if (unit?.trailer) return (
      <svg viewBox="0 0 520 215" role="img" aria-label={label} className="max-h-full w-full">
        <g aria-hidden="true">
          <g transform="translate(140 0)"><VehicleIllustration coupled vehicle={vehicle} label={label} /></g>
          <g transform="translate(-12 0)">
            <VehicleIllustration coupled vehicle={unit.source} label={label} cargoView={cargoView} distribution={distribution} />
          </g>
        </g>
      </svg>
    );
  }
  const motion = 'motion-safe:transition-[opacity,transform] motion-safe:duration-500 motion-safe:ease-out';
  const lift = cargoView === 'open' ? 'translate(0 -160)' : 'translate(0 0)';
  const wall = { className: motion, opacity: reveal ? 0 : 1, transform: lift };
  const cargoArea = (left: number, top: number, width: number, height: number) => distribution && (
    <g className={motion} opacity={reveal ? 1 : 0}>
      <rect x={left} y={top} width={width} height={height} fill="#edf7fc" stroke="#91b5c9" rx={3} />
      {distribution.units.map((unit, index) => (
        <g key={index} transform={`translate(${left + width * (1 - unit.x - unit.length)} ${top + height * (1 - unit.y - unit.height)})`}>
          <rect width={width * unit.length} height={height * unit.height} rx="1.5" fill={distribution.source === 'plan' ? unit.color : '#c99765'} stroke="#fff" />
          <rect y={height * unit.height * .79} width={width * unit.length} height={height * unit.height * .09} fill={unit.color} />
        </g>
      ))}
      <rect x={left} y={top} width={width} height={height} fill="#00b7ed" className={motion}
        opacity={cargoView === 'through' ? .12 : 0} transform={lift} />
    </g>
  );
  const cabLeft=tractor?251:301,cabEnd=tractor?360:388,roof=59+(1-p.roof)*42,roofEnd=cabEnd-10-p.rake*75;
  const cabPath=p.id==='generic'?(tractor?'M251 161V68q0-8 8-8h52l36 52 13 9v40z':'M301 161V67q0-8 8-8h28l37 53 14 9v40z'):`M${cabLeft} 161V${roof+8}q0-8 8-8h${roofEnd-cabLeft-8}l${p.rake*75-4} ${112-roof} 14 9v40z`;
  const vanRoofEnd=p.id==='generic'?293:328-p.rake*80;
  const wheel = (x: number, y = 166) => <g key={x}>
    <circle cx={x} cy={y} r="19" fill="#172b46" />
    <circle cx={x} cy={y} r="11" fill="#94a9bd" stroke="#dbe7ee" strokeWidth="3" />
    <circle cx={x} cy={y} r="4" fill="#3e566e" />
  </g>;
  return <svg viewBox="0 0 440 215" role="img" aria-label={label} data-body={body} data-cab-profile={p.id}
    width={coupled ? 440 : undefined} height={coupled ? 215 : undefined}
    className={coupled ? undefined : compact ? 'h-9 w-18 shrink-0' : 'max-h-full w-full'}>
    <defs>
      <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#d7e8f0" /></linearGradient>
      <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#24405e" /><stop offset="1" stopColor="#5b8ea9" /></linearGradient>
      <linearGradient id={`${id}-blue`} x1="0" x2="1"><stop stopColor="#00b9e8" /><stop offset="1" stopColor="#009bd1" /></linearGradient>
    </defs>
    {!compact && !coupled && <><ellipse cx="220" cy="186" rx="186" ry="9" fill="#7899b0" opacity=".12" /><path d="M20 190h400M50 199h340" stroke="#a4c9da" strokeWidth="1" opacity=".25" /></>}
    {shape === 'unknown' ? <g stroke="#8aa8ba" strokeWidth="2" strokeDasharray="6 5" fill={`url(#${id}-body)`}>
      <path d="M74 150v-41l34-30h70l35 30h142v41z" /><path d="M116 85h51l25 28h-89z" fill={`url(#${id}-glass)`} />
      {wheel(125, 151)}{wheel(316, 151)}
    </g> : van ? <>
      <path d={shape === 'car' ? 'M58 155v-29l45-12 39-34h113l53 37 62 11 12 27z' : `M55 156V73q0-14 15-14h${vanRoofEnd-70}l${346-vanRoofEnd} 48 27 13q9 4 9 15v21z`} fill={`url(#${id}-body)`} stroke="#88a9bc" strokeWidth="1.5" />
      <path d={shape === 'car' ? 'M122 113l28-25h47v25zm85 0V88h43l36 25z' : `M266 68h${Math.max(14,vanRoofEnd-270)}l${337-vanRoofEnd+4} 44H266zm-52 0h40v44h-40z`} fill={`url(#${id}-glass)`} />
      {shape === 'bus' && [78, 120, 162].map(x => <rect key={x} x={x} y="69" width="33" height="42" rx="3" fill={`url(#${id}-glass)`} />)}
      {shape === 'van' && <>
        {cargoArea(62,67,144,73)}
        <g {...wall}><path d="M76 77h119v59H76zM204 66v86M263 116v35" fill="none" stroke="#b4cbd7" /><path d="M72 132h123" stroke="#00afe0" strokeWidth="3" /><text x="82" y="112" fill="#009fcf" fontSize="16" fontWeight="700" fontFamily="Arial, sans-serif">freightbook.ai</text></g>
      </>}
      <path d="M57 146h47m48 0h131m48 0h48" stroke={`url(#${id}-blue)`} strokeWidth="7" />
      <rect x="352" y="126" width="24" height="8" rx="3" fill="#fff" stroke="#b0c7d1" />
      <rect x="51" y="128" width="5" height="14" rx="2" fill="#f98173" />
      <path d="M236 123h13" stroke="#708fa5" strokeWidth="3" strokeLinecap="round" />
      {wheel(126, 155)}{wheel(307, 155)}
    </> : <>
      {!trailer && <>
        <path d={cabPath} fill={`url(#${id}-body)`} stroke="#88a9bc" strokeWidth="1.5" />
        <path d={`M${cabLeft+12} ${roof+11}h${Math.max(10,roofEnd-cabLeft-18)}l${Math.max(8,p.rake*62)} ${100-roof}H${cabLeft+12}z`} fill={`url(#${id}-glass)`} />
        <path d={tractor ? 'M258 139h96' : 'M309 139h72'} stroke={`url(#${id}-blue)`} strokeWidth="8" />
        <path d={tractor ? 'M333 116h13v-16' : 'M362 116h13v-16'} fill="none" stroke="#46667c" strokeWidth="3" />
        <rect x={tractor ? 263 : 314} y="119" width="12" height="3" rx="1.5" fill="#7e9daf" />
        <rect x={tractor ? 343 : 371} y="147" width="14" height="6" rx="2" fill="#fff" />
      </>}
      {body==='tanker'||body==='silo' ? <><rect x="49" y="66" width={bodyWidth-10} height="82" rx="37" fill={`url(#${id}-body)`} stroke="#88a9bc" strokeWidth="1.5" /><path d="M114 68v78m100-78v78" stroke="#acc4d1" strokeWidth="5" /><path d={`M68 106h${bodyWidth-40}`} stroke="#00afe0" strokeWidth="4" />{body==='silo'&&[110,210].map(x=><path key={x} d={`M${x-20} 138l20 23 20-23`} fill="#a9c1cf" stroke="#88a9bc"/>)}</> : body==='dump'?<><path d={`M42 82h${bodyWidth}l-18 66H65z`} fill={`url(#${id}-body)`} stroke="#88a9bc" strokeWidth="2"/><path d={`M43 82h${bodyWidth}`} stroke="#00afe0" strokeWidth="6"/>{[82,135,188,241].map(x=><path key={x} d={`M${x} 88l8 55`} stroke="#89acbf" strokeWidth="4"/>)}</>:!tractor && <>
        {cargoArea(42,44,bodyWidth,108)}
        {!flatbed && <g {...wall}><rect x="42" y="44" width={trailer ? 344 : 251} height="108" rx="5" fill={`url(#${id}-body)`} stroke="#88a9bc" strokeWidth="1.5" /><path d={trailer ? 'M48 131h332' : 'M48 131h239'} stroke={`url(#${id}-blue)`} strokeWidth="12" />
          <text x={trailer ? 104 : 75} y="103" fill="#009fcf" fontSize="24" fontWeight="700" fontFamily="Arial, sans-serif">freightbook.ai</text>
          {body==='curtain'&&[65,105,145,185,225,265].map(x=><path key={x} d={`M${x} 49v94m-3 0v7h6v-7`} stroke="#8aaabb" fill="none"/>)}
          {body==='container'&&Array.from({length:Math.floor(bodyWidth/15)},(_,i)=><path key={i} d={`M${52+i*15} 50v94`} stroke="#94b3c3" strokeWidth="3"/>)}
          {body==='reefer'&&<g><rect x={bodyEnd-14} y="52" width="22" height="48" rx="4" fill="#eaf4f9" stroke="#88a9bc"/>{[62,70,78,86].map(y=><path key={y} d={`M${bodyEnd-10} ${y}h14`} stroke="#46667c" strokeWidth="2"/>)}</g>}
        </g>}
        {body==='carrier'&&<g stroke="#789aac" strokeWidth="4"><path d={`M42 96h${bodyWidth}M60 96v57m100-57v57m100-57v57`}/>{[94,211].map(x=><g key={x}><path d={`M${x-34} 90v-13l15-4 13-12h30l17 15 7 3v11z`} fill="#d5e8f1" strokeWidth="2"/><circle cx={x-18} cy="89" r="6" fill="#172b46"/><circle cx={x+30} cy="89" r="6" fill="#172b46"/></g>)}</g>}
        <path d={trailer ? 'M44 153h341' : 'M44 153h250'} stroke="#46647a" strokeWidth="7" />
      </>}
      {tractor && <><rect x="83" y="150" width="170" height="12" rx="3" fill="#46647a" /><rect x="150" y="141" width="60" height="7" rx="3" fill="#253f57" /></>}
      {trailer ? <>{Array.from({length:spec.axles},(_,i)=>wheel(90+i*40))}{!coupled && <path d="M330 159v20h19" stroke="#708fa5" strokeWidth="4" fill="none" />}</> : <>{Array.from({length:spec.axles-1},(_,i)=>wheel((tractor?115:85)+i*40))}{wheel(tractor ? 301 : 341)}</>}
    </>}
  </svg>;
}
