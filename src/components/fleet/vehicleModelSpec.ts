import { vehicleSeriesProfile } from './vehicleSeriesProfiles';
export type VehicleModelData = {
  registration_number?: string | null;
  vehicle_type?: string;
  make?: string | null;
  model?: string | null;
  transport_type?: string;
  length_m?: number;
  width_m?: number;
  height_m?: number;
  features?: Record<string, any> | null;
  linked_trailers?: VehicleModelData[];
};
export type VehicleBody =
  | 'box'
  | 'curtain'
  | 'reefer'
  | 'tanker'
  | 'flatbed'
  | 'container'
  | 'dump'
  | 'carrier'
  | 'van'
  | 'car'
  | 'bus'
  | 'aircraft'
  | 'ship'
  | 'tractor'
  | 'silo';
const positive = (value: unknown) => {
  const n = Number(String(value ?? '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** Recorded dimensions take precedence. Class presets are schematic, never manufacturer specifications. */
export function vehicleModelSpec(vehicle: VehicleModelData, simplified = false) {
  const f = vehicle.features || {},
    category = `${f.vehicle_class || ''} ${vehicle.vehicle_type || ''}`.toLowerCase();
  const bodyText = String(f.body_type || '').toLowerCase();
  const model = String(vehicle.model || '').toLowerCase();
  const series = vehicleSeriesProfile(vehicle.make, vehicle.model, simplified);
  const family = simplified ? vehicleSeriesProfile(vehicle.make, vehicle.model).cab.id : series.cab.id;
  const compact = family === 'compact' || /compact/.test(category);
  const medium = family === 'medium-van';
  const vanSeries =
    compact || medium || ['sprinter', 'crafter', 'transit', 'master', 'ducato', 'daily'].includes(family);
  const vanCab = f.resource_type === 'cargo_van' || /van|kombi/.test(category) || vanSeries;
  const light = f.legal_category ? f.legal_category === 'N1' : vanCab || /light|3\.5|3,5|laki/.test(category);
  const heavy = f.legal_category ? f.legal_category === 'N3' : /heavy|12t|tešk|tesk/.test(category);
  const trailerAsset = ['semi_trailer', 'trailer'].includes(f.resource_type);
  let body: VehicleBody = 'box';
  if (vehicle.transport_type === 'air' || /aircraft|avion/.test(category)) body = 'aircraft';
  else if (vehicle.transport_type === 'sea' || /ship|vessel|brod/.test(category)) body = 'ship';
  else if (/tanker|cistern/.test(bodyText)) body = 'tanker';
  else if (/curtain|tautliner|cerad/.test(bodyText)) body = 'curtain';
  else if (/refrigerat|reefer|hladnja/.test(bodyText)) body = 'reefer';
  else if (/flatbed|platform/.test(bodyText)) body = 'flatbed';
  else if (/container|kontejner/.test(bodyText)) body = 'container';
  else if (/dump|tipper|kiper/.test(bodyText)) body = 'dump';
  else if (/car carrier|autotransport/.test(bodyText)) body = 'carrier';
  else if (/bus|autobus/.test(category)) body = 'bus';
  else if (/passenger|automobil/.test(category)) body = 'car';
  else if (/tractor|teglja/.test(category) || f.resource_type === 'tractor_unit') body = 'tractor';
  else if (!trailerAsset && (vanCab || /panel van|furgon/.test(bodyText)) && !/box|sand|chassis/.test(bodyText))
    body = 'van';
  const codes: Record<string, VehicleBody> = {
    panel_van: 'van',
    box: 'box',
    curtainsider: 'curtain',
    tarpaulin: 'curtain',
    refrigerated: 'reefer',
    flatbed: 'flatbed',
    dropside: 'flatbed',
    container_chassis: f.container_module && f.container_module !== 'none' ? 'container' : 'flatbed',
    tipper: 'dump',
    tanker: 'tanker',
    silo: 'silo',
    car_transporter: 'carrier',
    swap_body: 'box',
    low_loader: 'flatbed',
    none: 'tractor',
  };
  if (body !== 'aircraft' && body !== 'ship' && Object.hasOwn(codes, f.body_type_code)) body = codes[f.body_type_code];
  const van = body === 'van' || body === 'car' || body === 'bus';
  const wheelbase = `${f.wheelbase_variant || ''} ${category} ${model}`;
  const roof = `${f.roof_variant || ''} ${model}`;
  const longVan = /long|extra|l[34]|xl/i.test(wheelbase);
  const highRoof = /high|extra|h[23]/i.test(roof);
  function defaultDimensions(): [number, number, number] {
    if (trailerAsset) return [f.resource_type === 'trailer' ? 7.8 : 13.6, 2.55, 4];
    if (body === 'tractor') return [6.2, 2.55, 3.7];
    if (body === 'aircraft') return [24, 25, 7];
    if (body === 'ship') return [60, 13, 18];
    if (body === 'bus') return [11, 2.5, 3.25];
    if (body === 'car') return [4.6, 1.84, 1.6];
    if (body === 'van') {
      if (compact) return [longVan ? 4.9 : 4.45, 1.84, 1.86];
      if (medium) return [longVan ? 5.4 : 5, 1.96, highRoof ? 2.32 : 1.97];
      let length = vanSeries ? 5.95 : 5.5;
      if (/l4|extra long/i.test(wheelbase)) length = 7.26;
      else if (longVan) length = 6.85;
      else if (/l1|short/i.test(wheelbase)) length = 5.18;
      const height = /h1|low roof/i.test(roof) ? 2.28 : /h3|extra high/i.test(roof) ? 2.82 : 2.53;
      return [length, 2.02, height];
    }
    if (light) return [6, 2.15, 3.15];
    return heavy ? [10.5, 2.55, 4] : [8, 2.45, 3.6];
  }
  const defaults = defaultDimensions();
  const dims = f.dimensions || f.model_dimensions || {};
  const values = [
    positive(f.length_m ?? dims.length_m ?? vehicle.length_m),
    positive(f.width_m ?? dims.width_m ?? vehicle.width_m),
    positive(f.height_m ?? dims.height_m ?? vehicle.height_m),
  ];
  const [length, width, height] = values.map((n, i) => n ?? defaults[i]);
  const config = String(f.axle_configuration || f.configuration || '');
  const count =
    Number(config.match(/^(\d+)_axles?$/)?.[1]) || Math.round(Number(config.match(/(\d+)\s*[x×]/i)?.[1]) / 2);
  const axles = Math.min(
    6,
    Math.max(trailerAsset ? 1 : 2, count || (heavy || f.resource_type === 'semi_trailer' ? 3 : 2)),
  );
  const trailerText = String(f.trailer || '');
  const trailers = Array.isArray(vehicle.linked_trailers)
    ? vehicle.linked_trailers.length
    : f.resource_type
      ? 0
      : /^yes|^da|^ja/i.test(trailerText)
        ? /\(2\)/.test(trailerText)
          ? 2
          : 1
        : 0;
  return {
    body,
    length,
    width,
    height,
    axles,
    light,
    heavy,
    van,
    vanCab,
    trailers,
    series,
    trailerBody: String(f.trailer_body_type || trailerText.split('•')[1] || 'Box trailer'),
    tailLift: !!f.tail_lift,
    trailerAsset,
    recorded: values.every(Boolean),
    recordedDimensions: values,
    cabLength: trailerAsset
      ? 0
      : light || van
        ? 1.65
        : /sleeper|high|actros|fh|tgx|s-way/.test(model) || heavy
          ? 2.4
          : 2.05,
  };
}
