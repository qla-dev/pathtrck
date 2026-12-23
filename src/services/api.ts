import { Language, Role, type UserSubscription } from '../types';
import type { FleetTrackingMode } from '../lib/fleetTracking';
import {prepareDraftSubmission,submittedDraft,draftSubmissionFailed,setDraftTransport,draftSession} from './formDrafts';

export type ApiEnvelope<T> = {
  message: string;
  data: T;
  meta?: { current_page?: number; page_no?: number; last_page?: number; per_page?: number; limit?: number; total?: number; count?: number; attribution?: string; source_url?: string; categories?: number; coded?: number; selectable?: number; jurisdictions?: Record<string, number>; stored?: number; link_only?: number; manual?: number; email_sent?: boolean; has_more?: boolean; unlimited?: boolean; average_rating?: number; has_reviewed?: boolean; can_review?: boolean; my_review?: Record<string, unknown> | null };
  errors?: Record<string, string[]>;
};

export type LegalJurisdiction = 'BA' | 'EU' | 'HR' | 'RS';
/** One resource of a Lena skill: a legal-sources.json document, a web page or a screen of this app. */
export type LenaSkillSource =
  | { type: 'legal'; id: string; title: string; file: string; jurisdiction: LegalJurisdiction }
  | { type: 'link'; title: string; url: string }
  | { type: 'app'; title: string; view: string }
  /** A backend JSON data file, such as the container types catalogue; opened through lenaSkills.file. */
  | { type: 'file'; title: string; path: string; bytes: number };

export type LenaSkillRow = {
  id: string; name: string; description: string; folder: string;
  /** Display names from the file's "## Name" section. */
  names?: Partial<Record<'bs' | 'en' | 'de', string>>;
  kind: 'instructions' | 'skill'; shared: boolean; modes: string[]; scanners: boolean;
  /** The prompt, without the file's closing "## Name" section. */
  content: string;
  /** The file's resources from its folder's resources/resources.json. */
  sources: LenaSkillSource[];
  bytes: number; updatedAt: string;
};

/** One entry of agents/lena/legal-sources.json, as listed on the superadmin "Zakoni" screen. */
export type LegalSourceRow = {
  id: string;
  jurisdiction: LegalJurisdiction;
  jurisdictionName: string;
  title: string;
  publisher: string | null;
  folder: string;
  file: string;
  format: string;
  url: string | null;
  page: string | null;
  status: 'stored' | 'link' | 'manual';
  autoDiscover: boolean;
  bytes: number | null;
  retrieved: string | null;
  note: string | null;
};

export type CompanyTeamLicences = {
  company_id: number;
  plan: string;
  unlimited: boolean;
  inactive: boolean;
  used: number;
  total: number | null;
  available: number | null;
};

export type BusinessWorkspace = {
  id: number;
  name: string;
  owner_user_id: number;
  personal?: boolean;
  membership_role?: string;
  can_manage_team?: boolean;
  logo_url?: string | null;
  warehouse_first?: boolean;
};

export type ApiUser = {
  id: number;
  role_id: number;
  can_manage_company_team?: boolean;
  can_access_fleet?: boolean;
  name: string;
  email: string;
  username: string;
  phone?: string | null;
  language: string;
  country_code?: string | null;
  avatar_url?: string | null;
  cover_url?: string | null;
  headline?: string | null;
  bio?: string | null;
  have_fleet?: boolean;
  fleet_tracking_mode?: FleetTrackingMode | null;
  have_warehouse?: boolean;
  is_active: boolean;
  email_verified_at?: string | null;
  last_login_at?: string | null;
  created_at?: string | null;
  role?: { id: number; name: Exclude<Role, null>; label: string };
  companies?: Array<Record<string, unknown>>;
  driver?: Record<string, unknown> | null;
  customer_profile?: Record<string, unknown> | null;
};

export type ApiLoginResult = { token: string; token_type: 'Bearer'; user: ApiUser };
export type SocialAuthResult = ApiLoginResult | { needs_registration: true; email?: string; name?: string };
export type ListParams = Record<string, string | number | boolean | undefined>;
export type FuelStation = {
  id: number;
  source: 'fuelo';
  source_type: string;
  source_id: string;
  name?: string | null;
  brand?: string | null;
  operator?: string | null;
  address?: string | null;
  latitude: number;
  longitude: number;
  opening_hours?: string | null;
  hgv?: boolean | null;
  fuel_types?: string[] | null;
  last_synced_at?: string | null;
};

export type VehicleReturnPhoto = {
  fleet_company_id?: number;
  id: number;
  name: string;
  mime_type: string;
  size_bytes: number;
};

export type VehicleReturnInspection = {
  id: number;
  vehicle_id: number;
  load_id?: number | null;
  mileage_km: number;
  fuel_level_percent: number;
  has_damage: boolean;
  damage_notes?: string | null;
  parking_location?: string | null;
  parking_latitude?: number | string | null;
  parking_longitude?: number | string | null;
  inspected_at: string;
  recorded_by?: { id: number; name: string } | null;
  photos: VehicleReturnPhoto[];
};

export const AI_DISPATCH_SUBJECT_PREFIX = 'AI Dispatch — ';

export type ScanImage = { base64: string; mimeType?: string; filename?: string };
export type HsCodeMatch = {
  catalogId?: number;
  code: string;
  name?: string;
  description: string;
  confidence: number;
  fullName?: string;
  parentCode?: string | null;
  section?: string;
  depth?: number;
  selectable?: boolean;
  headingCode?: string;
  headingName?: string;
  chapterCode?: string;
  chapterName?: string;
  version?: string;
};
export type TariffCatalogRow = HsCodeMatch & {
  ex?: string | null;
  sourceName?: string | null;
};
export type TariffCategory = {
  id: string;
  label: string;
  count: number;
  selectableCount: number;
};
export type CustomsDocument = {
  code: string;
  label: string;
  downloadable: boolean;
  formType?: 'dis' | 'osi' | 'dv1' | 'znp' | null;
  source?: 'matched' | 'manual';
};
export type PublicModuleCounts = {
  recipients: number;
  tariff_codes: number;
};
export type PublicTrackingSummary = {
  tracking_number: string;
  load_id?: string;
  title: string;
  status: string;
  transport_type?: string | null;
  carrier?: string | null;
  origin?: { city: string; country_code: string } | null;
  destination?: { city: string; country_code: string } | null;
  estimated_delivery_at?: string | null;
  latest_event?: {
    status: string;
    title: string;
    location?: string | null;
    occurred_at?: string | null;
  } | null;
  load?: Record<string, unknown>;
};
export type LoadPartyMatch = {
  role: string;
  name: string;
  taxNumber: string;
  city: string;
  countryCode: string;
};
export type LoadScanResult = {
  documentText?: string;
  isDocument: boolean;
  /** Which kind of paperwork the scanned file is, as a DOCUMENT_TYPES code. Empty when unclear. */
  documentType?: string;
  sender?: LoadPartyMatch;
  receiver?: LoadPartyMatch;
  customerCandidates?: LoadPartyMatch[];
  consigneeName: string;
  consigneeTaxNumber: string;
  consigneeCity: string;
  consigneeCountryCode: string;
  consignee: Record<string, unknown> | null;
  title: string;
  transportType: string;
  storageTarget?: 'own' | 'exchange' | '';
  warehouseId?: number | null;
  warehouseName?: string;
  cargoType: string;
  goodsType: string;
  hsSearchTerms: string;
  hsCodes: HsCodeMatch[];
  weightKg: number;
  pallets: number;
  bodyType: string;
  lengthM: number;
  widthM: number;
  heightM: number;
  volumeM3: number;
  dimensionScope?: 'overall' | 'per_unit';
  quantityMeasure?: string;
  containerSelections?: Array<{ type: string; quantity: string | number }>;
  vehicleType: string;
  loadingEquipment: string;
  characteristics: string;
  specialRequirements: string[];
  transportMode: string;
  deliveryProof: string;
  requiresTracking: boolean;
  pickupCity: string;
  pickupPostalCode: string;
  pickupCountryCode: string;
  pickupAddress: string;
  pickupLatitude: number | null;
  pickupLongitude: number | null;
  pickupDate: string;
  pickupDateTo: string;
  pickupTimeFrom: string;
  pickupTimeTo: string;
  deliveryCity: string;
  deliveryPostalCode: string;
  deliveryCountryCode: string;
  deliveryAddress: string;
  deliveryLatitude: number | null;
  deliveryLongitude: number | null;
  deliveryDate: string;
  deliveryDateTo: string;
  deliveryTimeFrom: string;
  deliveryTimeTo: string;
  currency: string;
  budget: number;
  priceTerms: string;
  declaredValue: number;
  declaredValueCurrency: string;
  incoterm: string;
  paymentDueDays: number;
  temperatureMin: number | null;
  temperatureMax: number | null;
  requiresAdr: boolean;
  requiresTailLift: boolean;
  tollRoadsIncluded: boolean;
  ferryIncluded: boolean;
  cmrRequired: boolean;
  palletExchangeRequired: boolean;
  customsRequired: boolean;
  insuranceRequired: boolean;
  certificationRequired: boolean;
  inspectionServicesRequired: boolean;
  isUrgent: boolean;
  contactName: string;
  contactPhone: string;
  contactMobile: string;
  contactFax: string;
  contactEmail: string;
  bookingReference: string;
  notes: string;
  customFields: { label: string; value: string }[];
  confidence: number;
  warnings: string[];
};

export type BulkLoadRow = {
  title: string;
  cargoType: string;
  goodsType: string;
  hsSearchTerms: string;
  hsCodes: HsCodeMatch[];
  weightKg: number;
  pallets: number;
  bodyType: string;
  pickupCity: string;
  pickupCountryCode: string;
  pickupDate: string;
  deliveryCity: string;
  deliveryCountryCode: string;
  deliveryDate: string;
  currency: string;
  budget: number;
  bookingReference: string;
  notes: string;
};
export type BulkLoadScanResult = { isDocument: boolean; rows: BulkLoadRow[]; warnings: string[] };

export type LiveAircraft = {
  hex: string;
  type?: string;
  flight?: string;
  r?: string;
  t?: string;
  desc?: string;
  ownOp?: string;
  alt_baro?: number | 'ground';
  alt_geom?: number;
  gs?: number;
  track?: number;
  baro_rate?: number;
  squawk?: string;
  category?: string;
  lat: number;
  lon: number;
  seen?: number;
  dbFlags?: number;
  /** 'live' while transmitting, otherwise where the position came from. */
  position_source?: 'live' | 'last_seen' | 'registry';
  /** Unix seconds of the last reported position, for non-live results. */
  seen_at?: number;
};

export type AircraftAirport = {
  iata: string | null;
  icao: string | null;
  name: string | null;
  location: string | null;
  country: string | null;
  lat: number | null;
  lon: number | null;
};

export type AircraftDetails = {
  hex: string;
  registration: string | null;
  callsign: string | null;
  type: string | null;
  description: string | null;
  category: string | null;
  country: { name: string; code: string } | null;
  operator: { code: string; name: string | null; country: string | null; radio: string | null } | null;
  route: { code: string; airports: AircraftAirport[] } | null;
  /** Any of 'military', 'interesting', 'pia', 'ladd'. */
  db_flags: string[];
  position_source: 'live' | 'last_seen' | 'registry';
  seen_at: number | null;
  position: { lat: number; lon: number } | null;
  altitude: number | 'ground' | null;
  ground_speed: number | null;
  track: number | null;
  squawk: string | null;
};

export type AircraftTracePoint = {
  lat: number;
  lon: number;
  altitude: number | null;
  timestamp: number;
};

export type AircraftTrace = { segments: AircraftTracePoint[][] };

export type LiveVessel = {
  mmsi: string;
  name?: string;
  lat: number;
  lon: number;
  speed?: number;
  course?: number;
  heading?: number;
  navigation_status?: number;
  ship_type?: number;
  destination?: string;
  callsign?: string;
  updated_at?: string;
  provider?: string;
  source?: string;
};

export type VesselDetails = {
  imo: number | null;
  draught: number | null;
  length: number | null;
  beam: number | null;
  mmsi: string;
  name: string | null;
  callsign: string | null;
  country: { name: string; code: string } | null;
  ship_type: string | null;
  ship_type_code: number | null;
  navigation_status: string | null;
  destination: string | null;
  position: { lat: number; lon: number } | null;
  speed: number | null;
  course: number | null;
  heading: number | null;
  updated_at: string | null;
  provider: string | null;
};

const API_BACKENDS = {
  local: 'http://127.0.0.1:8000/api',
  production: 'https://freightbook.ai/endpoints/api',
} as const;

const configuredBackend = String(import.meta.env?.VITE_API_BACKEND || (import.meta.env?.DEV ? 'local' : 'production')).toLowerCase();
export const API_BASE_URL = String(import.meta.env?.VITE_API_URL || API_BACKENDS[configuredBackend as keyof typeof API_BACKENDS] || API_BACKENDS.local)
  .replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'freightbook_api_token';

export class ApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly errors: Record<string, string[]> = {}, public readonly code?: string) {
    super(message);
  }
}

const getToken = () => typeof window === 'undefined' ? null : window.localStorage.getItem(TOKEN_STORAGE_KEY);
const setToken = (token: string | null) => {
  if (typeof window === 'undefined') return;
  if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
};

const makeRequest = (sessionToken?: string) => async <T>(path: string, options: RequestInit = {}): Promise<ApiEnvelope<T>> => {
  const formSubmission=sessionToken===undefined?await prepareDraftSubmission(path,(options.method||'GET').toUpperCase(),options.body):null;
  if(formSubmission&&formSubmission.entry.owner!==draftSession())throw new Error('The account changed. Reopen the form before submitting.');
  const headers = new Headers(options.headers);
  if(formSubmission){headers.set('X-Form-Draft',formSubmission.id);headers.set('X-Form-Draft-Revision',String(formSubmission.revision));}
  const token = sessionToken ?? getToken();
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  headers.set('Accept', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
    credentials: 'omit', ...options, headers,
  });
  const payload = await response.json().catch(() => null) as ApiEnvelope<T> | null;
  if (!response.ok || !payload) {
    if (response.status === 401 && sessionToken === undefined) setToken(null);
    const code = (payload as (ApiEnvelope<T> & {code?: string}) | null)?.code;
    if(formSubmission)draftSubmissionFailed(formSubmission.entry,response.status,code);
    const message = response.status >= 500
      ? code === 'DATABASE_BUSY' ? 'The database is busy. Please try again shortly.' : 'The service is temporarily unavailable. Please try again.'
      : payload?.message || `API request failed (${response.status}).`;
    throw new ApiError(message, response.status, payload?.errors || {}, code);
  }
  if(formSubmission)submittedDraft(formSubmission.entry,payload);
  return payload;
};

const request = makeRequest();
setDraftTransport(request);

const openDocument = async (path: string): Promise<void> => {
  const popup = window.open('', '_blank');
  if (!popup) throw new ApiError('Allow pop-ups to open this document.', 0);

  popup.document.write('<!doctype html><title>Loading…</title><p style="font-family:sans-serif;padding:24px">Loading document…</p>');
  const headers = new Headers({ Accept: 'text/html' });
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  try {
    const response = await fetch(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
      credentials: 'omit', headers,
    });
    if (!response.ok) throw new ApiError(`Document could not be generated (${response.status}).`, response.status);
    const html = await response.text();
    popup.document.open();
    popup.document.write(html);
    popup.document.close();
  } catch (error) {
    popup.close();
    throw error;
  }
};

// Chat attachment files require the Bearer token (they're not publicly reachable), so a plain
// <a href> can't authenticate the request - fetch the bytes ourselves and hand the browser a blob:
// URL instead, either in a freshly-opened tab (inline types) or via a synthetic download click.
const fetchAttachmentBlob = async (path: string, name: string): Promise<Blob> => {
  const headers = new Headers();
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}/message-attachments/${path}?name=${encodeURIComponent(name)}`, {
    credentials: 'omit', headers,
  });
  if (!response.ok) throw new ApiError(`The file could not be loaded (${response.status}).`, response.status);
  return response.blob();
};

const fetchAuthenticatedBlob = async (path: string, init?: RequestInit): Promise<Blob> => {
  const headers = new Headers();
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (init?.body) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
    ...init, credentials: 'omit', headers,
  });
  if (!response.ok) {
    const failure = await response.json().catch(() => null);
    throw new ApiError(failure?.message || `File could not be loaded (${response.status}).`, response.status, failure?.errors || {});
  }
  return response.blob();
};

// The transcription endpoint takes base64 in JSON rather than multipart, because the recording is
// small and JSON keeps it on the same authenticated request path as every other call here.
const blobToBase64 = (blob: Blob): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onerror = () => reject(new Error('The recording could not be read.'));
  // readAsDataURL gives "data:audio/webm;codecs=opus;base64,AAAA..." - the API wants only the tail.
  reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
  reader.readAsDataURL(blob);
});

/** Maps a MediaRecorder MIME type onto the container names the transcription endpoint accepts. */
const audioBlobFormat = (blob: Blob): string => {
  const mime = blob.type.split(';')[0].trim().toLowerCase();
  const known: Record<string, string> = {
    'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a',
    'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/flac': 'flac', 'audio/aac': 'aac',
  };
  // Chrome and Firefox both record webm/opus; Safari records mp4. Anything unrecognised is sent as
  // webm rather than rejected here, so a new browser default fails loudly at the API, not silently.
  return known[mime] ?? 'webm';
};

const downloadAuthenticatedFile = async (path: string, name: string, init?: RequestInit): Promise<void> => {
  const objectUrl = URL.createObjectURL(await fetchAuthenticatedBlob(path, init));
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
};

const openMessageAttachment = async (path: string, name: string, inline: boolean): Promise<void> => {
  if (!inline) {
    const blob = await fetchAttachmentBlob(path, name);
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
    return;
  }

  const popup = window.open('', '_blank');
  if (!popup) throw new ApiError('Allow pop-ups to open this file.', 0);
  popup.document.write('<!doctype html><title>Loading…</title><p style="font-family:sans-serif;padding:24px">Loading file…</p>');

  try {
    const blob = await fetchAttachmentBlob(path, name);
    popup.location.href = URL.createObjectURL(blob);
  } catch (error) {
    popup.close();
    throw error;
  }
};

// Load documents are behind the same Bearer token as chat attachments, so they take the same route:
// fetch the bytes, hand the browser a blob: URL.
const openLoadDocument = async (id: string | number, name: string, inline: boolean): Promise<void> => {
  const headers = new Headers();
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}/documents/${id}/download${inline ? '?inline=1' : ''}`, {
    credentials: 'omit', headers,
  });
  if (!response.ok) throw new ApiError(`The file could not be loaded (${response.status}).`, response.status);

  const objectUrl = URL.createObjectURL(await response.blob());
  if (inline) {
    window.open(objectUrl, '_blank');
  } else {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
};

// Legal source PDFs live on the API host too. Open them through the same blob-preview path as
// load documents so a frontend dev server URL is never mistaken for the backend URL.
const openLegalSource = async (source: string): Promise<void> => {
  const popup = window.open('', '_blank');
  if (!popup) throw new ApiError('Allow pop-ups to open this file.', 0);
  popup.document.write('<!doctype html><title>Loading…</title><p style="font-family:sans-serif;padding:24px">Loading document…</p>');
  try {
    popup.location.href = URL.createObjectURL(await fetchAuthenticatedBlob(`/legal-sources/${encodeURIComponent(source)}`));
  } catch (error) {
    popup.close();
    throw error;
  }
};

const queryString = (params: ListParams = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => { if (value !== undefined) query.set(key, String(value)); });
  return query.toString();
};

const makeResourceApi = <T extends Record<string, unknown>>(resource: string, request: ReturnType<typeof makeRequest>) => ({
  list: async (params: ListParams = {}) => {
    const query = queryString(params);
    return request<T[]>(query ? `/${resource}?${query}` : `/${resource}`);
  },
  get: async (id: number | string) => request<T>(`/${resource}/${id}`),
  create: async (data: Partial<T> | Record<string, unknown>) => request<T>(`/${resource}`, { method: 'POST', body: JSON.stringify(data) }),
  update: async (id: number | string, data: Partial<T> | Record<string, unknown>) => request<T>(`/${resource}/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: async (id: number | string) => request<null>(`/${resource}/${id}`, { method: 'DELETE' }),
});

export const resourceApi = <T extends Record<string, unknown>>(resource: string) => makeResourceApi<T>(resource, request);

export const createApiClient = (sessionToken?: string) => {
  const request = makeRequest(sessionToken);
  const resourceApi = <T extends Record<string, unknown>>(resource: string) => makeResourceApi<T>(resource, request);
  return {
  fleetOperations: {
    notifications: () => request<Array<Record<string,any>>>('/fleet-operations/notifications'),
    companies: () => request<Array<{id:number;name:string}>>('/fleet-operations/companies'),
    get: <T = Record<string, any>>(company:number, path:string, options:RequestInit = {}) => request<T>(`/fleet-operations/${company}/${path}`, options),
    send: <T = Record<string, any>>(company:number, path:string, body:unknown, method='POST') => request<T>(`/fleet-operations/${company}/${path}`, {method,body:body instanceof FormData?body:JSON.stringify(body)}),
    file: (company:number,id:number) => fetchAuthenticatedBlob(`/fleet-operations/${company}/files/${id}`),
  },
  lenaGuest: {
    start: (code: string, lang: string, mode: 'cbm' | 'free') => request<{ token: string; user_id: number; conversation_id: number }>('/lena-guest/session', { method: 'POST', body: JSON.stringify({ code, lang, mode }) }),
    current: () => request<Record<string, unknown>>('/lena-guest/current'),
    publish: (updatedAt: string) => request<Record<string, unknown>>('/lena-guest/publish', { method: 'POST', body: JSON.stringify({ confirmed: true, draft_updated_at: updatedAt }) }),
    conversations: (page = 1) => request<Array<Record<string, unknown>>>(`/lena-guest/conversations?page=${page}`),
    conversation: (id: number) => request<Record<string, unknown>>(`/lena-guest/conversations/${id}`),
  },
  lenaCatalog: () => request<import('../lib/lenaCatalog').LenaCatalogData>('/lena/catalog'),
  health: () => request<{ status: string; timestamp: string }>('/health'),
  aircraft: {
    list: (params: { south: number; west: number; north: number; east: number; search?: string }) =>
      request<LiveAircraft[]>(`/aircraft?${queryString(params)}`),
    trace: (hex: string) => request<AircraftTrace>(`/aircraft/${encodeURIComponent(hex)}/trace`),
    details: (hex: string) => request<AircraftDetails>(`/aircraft/${encodeURIComponent(hex)}/details`),
  },
  vessels: {
    search: (search: string) => request<LiveVessel[]>(`/vessels?${queryString({ search })}`),
    list: (params: { south: number; west: number; north: number; east: number; search?: string }) =>
      request<LiveVessel[]>(`/vessels?${queryString(params)}`),
    details: (mmsi: string) => request<VesselDetails>(`/vessels/${encodeURIComponent(mmsi)}/details`),
  },
  fuelStations: {
    list: (params: { south: number; west: number; north: number; east: number; limit?: number }) =>
      request<FuelStation[]>(`/fuel-stations?${queryString(params)}`),
  },
  vehicleReturns: {
    history: (vehicleId: number | string) => request<VehicleReturnInspection[]>(`/vehicles/${vehicleId}/return-inspections`),
    create: (loadId: number | string, data: { mileageKm: number; fuelLevelPercent: number; hasDamage: boolean; damageNotes?: string; parkingLocation?: string; parkingLatitude?: number | null; parkingLongitude?: number | null; photos: File[] }) => {
      const form = new FormData();
      form.append('mileage_km', String(data.mileageKm));
      form.append('fuel_level_percent', String(data.fuelLevelPercent));
      form.append('has_damage', data.hasDamage ? '1' : '0');
      if (data.damageNotes) form.append('damage_notes', data.damageNotes);
      if (data.parkingLocation) form.append('parking_location', data.parkingLocation);
      if (data.parkingLatitude != null && data.parkingLongitude != null) {
        form.append('parking_latitude', String(data.parkingLatitude));
        form.append('parking_longitude', String(data.parkingLongitude));
      }
      data.photos.forEach((photo) => form.append('photos[]', photo));
      return request<VehicleReturnInspection>(`/loads/${loadId}/vehicle-return`, { method: 'POST', body: form });
    },
    photo: (photoId: number | string) => fetchAuthenticatedBlob(`/vehicle-return-photos/${photoId}`),
  },
  auth: {
    hasSession: () => Boolean(getToken()),
    login: async (login: string, password: string) => {
      const response = await request<ApiLoginResult>('/auth/login', { method: 'POST', body: JSON.stringify({ login, password }) });
      setToken(response.data.token);
      return response.data;
    },
    register: async (data: {
      role: string; name: string; email: string; username: string; password: string; language: Language;
      license_number?: string; license_country_code?: string; license_expires_at?: string;
    }) => {
      const response = await request<ApiLoginResult>('/auth/register', { method: 'POST', body: JSON.stringify(data) });
      setToken(response.data.token);
      return response.data;
    },
    me: async () => (await request<ApiUser>('/auth/me')).data,
    updateProfile: async (data: Record<string, unknown>) => (await request<ApiUser>('/auth/profile', { method: 'PUT', body: JSON.stringify(data) })).data,
    uploadImage: async (file: File) => {
      const form = new FormData();
      form.append('image', file);
      return (await request<{ url: string }>('/auth/profile/image', { method: 'POST', body: form })).data.url;
    },
    logout: async () => { try { await request<null>('/auth/logout', { method: 'POST' }); } finally { setToken(null); } },
    google: async (accessToken: string, role?: string) => {
      const response = await request<SocialAuthResult>('/auth/google', { method: 'POST', body: JSON.stringify({ access_token: accessToken, role }) });
      if ('token' in response.data) setToken(response.data.token);
      return response.data;
    },
    apple: async (identityToken: string, fullName?: string, role?: string) => {
      const response = await request<SocialAuthResult>('/auth/apple', { method: 'POST', body: JSON.stringify({ identity_token: identityToken, full_name: fullName, role }) });
      if ('token' in response.data) setToken(response.data.token);
      return response.data;
    },
  },
  roles: resourceApi<Record<string, unknown>>('roles'),
  teamRoleOptions: resourceApi<Record<string, unknown>>('team-role-options'),
  reviews: {
    list: (reviewableType: string, reviewableId: number | string) => request<Record<string, unknown>[]>(`/reviews?${queryString({ reviewable_type: reviewableType, reviewable_id: reviewableId })}`),
    create: (data: { reviewable_type: string; reviewable_id: number | string; rating: number; criteria: Record<string, number>; comment?: string }) => request<Record<string, unknown>[]>('/reviews', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  },
  users: {
    ...resourceApi<Record<string, unknown>>('users'),
  },
  customers: {
    ...resourceApi<Record<string, unknown>>('customers'),
    mine: resourceApi<Record<string, unknown>>('customers/mine').list,
    authorize: (id: number | string, email: string) => request<Record<string, unknown>>(`/customers/${id}/authorize`, {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  },
  customerOptions: (params: ListParams = {}) => {
    const query = queryString(params);
    return request<Record<string, unknown>[]>(query ? `/customer-options?${query}` : '/customer-options');
  },
  companies: {
    ...resourceApi<Record<string, unknown>>('companies'),
    onboard: (data: Record<string, unknown>) => request<Record<string, unknown>>('/companies/onboard', { method: 'POST', body: JSON.stringify(data) }),
  },
  transportOrders: {
    supplyChain:(id:number)=>request<Record<string,any>>(`/transport-orders/${id}/supply-chain`),
    list:()=>request<Record<string,any>[]>('/transport-orders'),
    sync:()=>request<Record<string,any>>('/transport-orders/sync-bookings',{method:'POST',body:'{}'}),
    get:(id:number)=>request<Record<string,any>>(`/transport-orders/${id}`),
    forLoad:(id:string)=>request<Record<string,any>>(`/transport-orders/by-load/${encodeURIComponent(id)}`),
    action:(id:number,action:string,body:Record<string,unknown>={})=>request<Record<string,any>>(`/transport-orders/${id}/${action}`,{method:'POST',body:JSON.stringify(body)}),
    participants:(id:number)=>request<Record<string,any>[]>(`/transport-orders/${id}/participants`),
    review:(id:number,body?:Record<string,unknown>)=>request<Record<string,any>>(`/transport-orders/${id}/cargo-review`,body?{method:'POST',body:JSON.stringify(body)}:undefined),
    document:(id:number,document:number,name:string)=>downloadAuthenticatedFile(`/transport-orders/${id}/documents/${document}`,name),
  },
  companyMemberships: {
    ...resourceApi<Record<string, unknown>>('company-memberships'),
    licences: (companyId: number) => request<CompanyTeamLicences>(`/company-memberships/licences?company_id=${companyId}`),
  },
  companyInvitations: {
    ...resourceApi<Record<string, unknown>>('company-invitations'),
    accept: (token: string) => request<{ company_id: number } | null>('/company-invitations/accept', {
      method: 'POST', body: JSON.stringify({ token }),
    }),
    availableUsers: (params: ListParams = {}) => {
      const query = queryString(params);
      return request<Record<string, unknown>[]>(query ? `/company-invitations/available-users?${query}` : '/company-invitations/available-users');
    },
  },
  drivers: resourceApi<Record<string, unknown>>('drivers'),
  vehicles: resourceApi<Record<string, unknown>>('vehicles'),
  fleetAccess: resourceApi<Record<string, unknown>>('fleet-access'),
  loads: {
    ...resourceApi<Record<string, unknown>>('loads'),
    trackingStatusCounts: async (params: ListParams = {}) => {
      const query = queryString(params);
      return request<Record<string, unknown>[]>(query ? `/loads/tracking-status-counts?${query}` : '/loads/tracking-status-counts');
    },
    profileStatusCounts: async (params: ListParams = {}) => {
      const query = queryString(params);
      return request<Record<string, unknown>[]>(query ? `/loads/profile-status-counts?${query}` : '/loads/profile-status-counts');
    },
    publicList: () => request<Record<string, unknown>[]>('/public-loads'),
    updateStatus: (id: number | string, status: string) => request<Record<string, unknown>>(`/loads/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
    book: (id: number | string, options?: { companyId?: number; driverUserId?: number }) => request<Record<string, unknown>>(`/loads/${id}/book`, {
      method: 'POST',
      body: JSON.stringify({ company_id: options?.companyId, driver_user_id: options?.driverUserId }),
    }),
    recommendContainers: (cargo: Partial<LoadScanResult>) => request<import('../lib/containerRecommendations').ContainerRecommendationResult>('/container-recommendations', {
      method: 'POST', body: JSON.stringify(cargo),
    }),
    scan: (images: ScanImage[], current?: LoadScanResult, conversationId?: number) => request<LoadScanResult>('/load-scans', {
      method: 'POST',
      body: JSON.stringify({ images, current, conversation_id: conversationId }),
    }),
    scanBulk: (images: ScanImage[]) => request<BulkLoadScanResult>('/load-scans/bulk', {
      method: 'POST',
      body: JSON.stringify({ images }),
    }),
    scanText: (description: string, current?: LoadScanResult, conversationId?: number, pendingStep?: string | null) => request<LoadScanResult>('/load-scans/text', {
      method: 'POST',
      body: JSON.stringify({ description, current, conversation_id: conversationId, pending_step: pendingStep }),
    }),
    scanBulkText: (text: string) => request<BulkLoadScanResult>('/load-scans/bulk/text', {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
    createBulk: (loads: Record<string, unknown>[]) => request<Record<string, unknown>[]>('/loads/bulk', {
      method: 'POST',
      body: JSON.stringify({ loads }),
    }),
  },
  landing: {
    moduleCounts: () => request<PublicModuleCounts>('/public-module-counts'),
    tracking: (trackingNumber: string) => request<PublicTrackingSummary>(`/public-tracking/${encodeURIComponent(trackingNumber)}`),
  },
  hsCodes: {
    search: (query: string, limit = 8, lang?: Language) => request<HsCodeMatch[]>(`/hs-codes?${queryString({ query, limit, lang: lang || undefined })}`),
    bulk: (codes: string[], lang?: Language) => request<HsCodeMatch[]>('/hs-codes/bulk', { method: 'POST', body: JSON.stringify({ codes, lang: lang || undefined }) }),
  },
  customsDocuments: {
    catalog: (search?: string) => request<CustomsDocument[]>(`/customs-documents?${queryString({ search })}`),
    match: (codes: string[]) => request<CustomsDocument[]>('/customs-documents/match', {
      method: 'POST',
      body: JSON.stringify({ codes }),
    }),
    download: (loadId: string | number, code: string, formData: Record<string, string | boolean> = {}) => downloadAuthenticatedFile(
      `/loads/${encodeURIComponent(loadId)}/customs-documents/${encodeURIComponent(code)}/download`,
      `${code}.docx`,
      { method: 'POST', body: JSON.stringify({ form_data: formData }) },
    ),
  },
  tariffs: {
    categories: (lang?: Language, section?: string) => request<TariffCategory[]>(`/tariffs/categories?${queryString({ lang: lang || undefined, section })}`),
    catalog: (params: { query?: string; section?: string; chapter?: string; page?: number; per_page?: number; lang?: Language }) =>
      request<TariffCatalogRow[]>(`/tariffs/catalog?${queryString({ ...params, lang: params.lang || undefined })}`),
  },
  loadStops: resourceApi<Record<string, unknown>>('load-stops'),
  offers: {
    ...resourceApi<Record<string, unknown>>('offers'),
    approve: (id: number | string, driverUserId?: number) => request<Record<string, unknown>>(`/offers/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify(driverUserId ? { driver_user_id: driverUserId } : {}),
    }),
  },
  shipments: resourceApi<Record<string, unknown>>('shipments'),
  shipmentWorkspaces: {
    opsToday:(id:number)=>request<Record<string,any>>(`/shipment-workspaces/${id}/ops-today`),
    cargoReview: (id:number, body?:Record<string,unknown>) => request<Record<string,any>>(`/shipment-workspaces/${id}/cargo-review`, body?{method:'POST',body:JSON.stringify(body)}:undefined),
    ...resourceApi<Record<string, unknown>>('shipment-workspaces'),
    update: (id: number | string, data: Record<string, unknown>) => request<Record<string, unknown>>(`/shipment-workspaces/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  },
  shipmentInvoice: (shipmentId: number | string, document: 'predracun' | 'a4-faktura') =>
    openDocument(`/shipments/${shipmentId}/invoice/${document}`),
  loadInvoice: (loadId: number | string, document: 'predracun' | 'a4-faktura') =>
    openDocument(`/loads/${loadId}/invoice/${document}`),
  paymentInvoice: (paymentId: number | string) =>
    openDocument(`/payments/${paymentId}/invoice`),
  routes: resourceApi<Record<string, unknown>>('routes'),
  trackingEvents: resourceApi<Record<string, unknown>>('tracking-events'),
  conversations: resourceApi<Record<string, unknown>>('conversations'),
  openSupportConversation: () => request<Record<string, unknown>>('/support-conversation', { method: 'POST' }),
  messages: resourceApi<Record<string, unknown>>('messages'),
  loadDrafts: resourceApi<Record<string, unknown>>('load-drafts'),
  formDrafts: {
    list:()=>request<any[]>('/form-drafts'),
    remove:(id:string)=>request<null>(`/form-drafts/${id}`,{method:'DELETE'}),
  },
  vehicleDrafts: {
    current: (company?: number,recoveryId?:string) => request<any>(`/vehicle-drafts/current?${new URLSearchParams({...company?{company_id:String(company)}:{},...recoveryId?{recovery_id:recoveryId}:{}})}`),
    save: (id: string, form: unknown, revision: number, company?: number) => request<any>(`/vehicle-drafts/${id}`, {method:'PUT',body:JSON.stringify({form,revision,company_id:company||null})}),
    remove: (id: string, company?: number) => request<any>(`/vehicle-drafts/${id}${company?`?company_id=${company}`:''}`, {method:'DELETE'}),
  },
  warehouses: {
    ...resourceApi<Record<string, unknown>>('warehouses'),
    linkCompany: (id: number, companyId: number) => request<{ id: number }>(`/warehouses/${id}/company`, {
      method: 'PATCH', body: JSON.stringify({ company_id: companyId }),
    }),
    onboard: (data: Record<string, unknown>) => request<Record<string, unknown>>('/warehouses/onboard', { method: 'POST', body: JSON.stringify(data) }),
  },
  // The dock ledger behind the warehouse dashboard's schedule panel, as a list of its own.
  warehouseMovements: {
    ...resourceApi<Record<string, unknown>>('warehouse-movements'),
    get: (id: number | string, companyId?: number) => request<Record<string, unknown>>(
      `/warehouse-movements/${id}${companyId ? `?company_id=${companyId}` : ''}`),
  },
  warehouse: {
    // One facility in full: its record, occupancy, what is stored inside right now, and its
    // recent inbound/outbound movements.
    status: (warehouseId: number | string) => request<Record<string, unknown>>(`/warehouses/${warehouseId}/status`),
    // No warehouse_id means the combined view across every facility the account operates.
    overview: (params: { warehouse_id?: number | string; company_id?: number } = {}) => {
      const query = queryString(params);
      return request<Record<string, unknown>>(query ? `/warehouse/overview?${query}` : '/warehouse/overview');
    },
  },
  // Real cargo for the load planner's rack rows, a page at a time: warehouse stock and current tracking loads.
  loadPlanning: {
    warehouseRack: (params: { page?: number; per_page?: number; company_id?: number } = {}) =>
      request<{ items: Record<string, unknown>[]; warehouses: Record<string, unknown>[] }>(`/load-planning/racks/warehouse?${queryString(params)}`),
    trackingRack: (params: { page?: number; per_page?: number; business_workspace_id?: number } = {}) =>
      request<Record<string, unknown>[]>(`/load-planning/racks/tracking?${queryString(params)}`),
  },
  aiCallLogs: {
    ...resourceApi<Record<string, unknown>>('ai-call-logs'),
    // Master-only: permanently deletes a conversation's ai_call_logs rows AND the conversation
    // itself. Separate from api.conversations.remove, which is a normal (soft) delete that never
    // touches the audit trail.
    purgeConversation: async (conversationId: number | string) =>
      (await request<null>(`/ai-call-logs/conversation/${conversationId}`, { method: 'DELETE' })).data,
  },
  messageAttachments: {
    upload: async (conversationId: number, file: File) => {
      const form = new FormData();
      form.append('conversation_id', String(conversationId));
      form.append('file', file);
      return request<{ path: string; name: string; type: string; size: number }>('/message-attachments', {
        method: 'POST',
        body: form,
      });
    },
    open: openMessageAttachment,
    /** The file's bytes, for showing an image inline (the endpoint needs the Bearer token, so no plain <img src>). */
    blob: fetchAttachmentBlob,
  },
  legalSources: {
    open: openLegalSource,
    list: (params: { search?: string; jurisdiction?: string; status?: string; page?: number; per_page?: number }) =>
      request<LegalSourceRow[]>(`/legal-sources?${queryString(params)}`),
  },
  lenaSkills: {
    list: () => request<LenaSkillRow[]>('/lena-skills'),
    file: (path: string) => request<{ path: string; content: string }>(`/lena-skills/file?${queryString({ path })}`),
  },
  dispatchChat: {
    speech: (text: string, lang: string, conversationId: number, signal?: AbortSignal) => fetchAuthenticatedBlob('/dispatch-chat/speech', {
      method: 'POST', body: JSON.stringify({ text, lang: lang.split(/[-_]/)[0], conversation_id: conversationId }), signal,
    }),
    /**
     * Server-side speech recognition - the primary of the two the chat panel uses. Whisper on Groq
     * hears accented Bosnian, German and freight vocabulary far better than the browser's built-in
     * engine, and works in browsers that have no built-in engine at all. `conversationId` is
     * omitted for the first turn of a thread that does not exist yet.
     */
    transcribe: async (audio: Blob, lang: string, conversationId?: number, signal?: AbortSignal) => (await request<{ text: string }>('/dispatch-chat/transcribe', {
      method: 'POST',
      body: JSON.stringify({
        audio: await blobToBase64(audio),
        format: audioBlobFormat(audio),
        lang: lang.split(/[-_]/)[0],
        conversation_id: conversationId,
      }),
      signal,
    })).data.text,
    /** The skills the next reply uses, named in the interface language, for LenaAI's thinking indicator. */
    skills: async (conversationId: number, lang?: string) => (await request<{ id: string; name: string }[]>('/dispatch-chat/skills', {
      method: 'POST',
      body: JSON.stringify({ conversation_id: conversationId, lang }),
    })).data ?? [],
    reply: async (conversationId: number, lang?: string, source: 'text' | 'voice' = 'text') => (await request<Record<string, unknown>>('/dispatch-chat', {
      method: 'POST',
      body: JSON.stringify({ conversation_id: conversationId, lang, input_mode: source }),
    })).data,
    answerStep: async (conversationId: number, step: string, value: string | null, displayText: string, skip: boolean, lang: string, source: 'text' | 'voice' = 'text') =>
      (await request<Record<string, unknown>>('/lena-guided-answer', {
        method: 'POST',
        body: JSON.stringify({ conversation_id: conversationId, step, value, display_text: displayText, skip, lang, input_mode: source }),
      })).data,
  },
  /**
   * Lena's live call. Unlike everything else here this one feature reaches OpenAI directly, because
   * a realtime session is a persistent WebRTC connection and OpenRouter serves only request/response
   * endpoints. Our own key never leaves the server: `session` returns a short-lived client secret
   * that the browser spends immediately on its own SDP exchange.
   */
  lenaRealtime: {
    /** Whether this deployment has been given an OpenAI key, so the call button can be hidden. */
    status: async () => (await request<{ configured: boolean }>('/lena-realtime/status')).data.configured,
    /** The skills behind a mode, so a live call can be given them the moment it enters one. */
    modeSkills: async (mode: string) => (await request<{ mode: string; skills: string[]; instructions: string }>('/lena-realtime/mode-skills', {
      method: 'POST',
      body: JSON.stringify({ mode }),
    })).data,
    /** One spoken turn, saved into the thread as it was actually said. Fire-and-forget by design. */
    saveTranscript: (conversationId: number, speaker: 'caller' | 'lena', text: string) =>
      request<{ saved: boolean }>('/lena-realtime/transcript', {
        method: 'POST',
        body: JSON.stringify({ conversation_id: conversationId, speaker, text }),
      }),
    /** Completes the call's log row once it ends; the realtime API only reports usage per response. */
    reportCallUsage: (usage: Record<string, number>, conversationId?: number, durationMs?: number) =>
      request<{ recorded: boolean }>('/lena-realtime/usage', {
        method: 'POST',
        body: JSON.stringify({ usage, conversation_id: conversationId, duration_ms: durationMs }),
      }),
    session: async (lang: string, conversationId?: number) => (await request<{
      opening_prompt?: string;
      client_secret: string;
      expires_at: number | null;
      model: string;
      calls_url: string;
    }>('/lena-realtime/session', {
      method: 'POST',
      body: JSON.stringify({ lang: lang.split(/[-_]/)[0], conversation_id: conversationId }),
    })).data,
  },
  notes: resourceApi<Record<string, unknown>>('load-notes'),
  documents: {
    ...resourceApi<Record<string, unknown>>('documents'),
    replace: (id: string | number, file: File) => { const form=new FormData();form.append('file',file);return request<Record<string,unknown>>(`/documents/${id}/replace`,{method:'POST',body:form}); },
    /** Uploads the file and creates its row in one call. Omitting `loadId` files it in the archive. */
    upload: async (input: { file: File; loadId?: string | null; loadDraftId?: string | number | null; vehicleId?: string | number | null; userId?: string | number | null; type?: string; name?: string; reference?: string | null; comment?: string | null; expiresAt?: string | null }) => {
      const form = new FormData();
      form.append('file', input.file);
      if (input.loadId) form.append('load_id', input.loadId);
      if (input.loadDraftId) form.append('load_draft_id', String(input.loadDraftId));
      if (input.vehicleId) form.append('vehicle_id', String(input.vehicleId));
      if (input.userId) form.append('user_id', String(input.userId));
      if (input.type) form.append('type', input.type);
      if (input.name) form.append('name', input.name);
      if (input.reference) form.append('reference', input.reference);
      if (input.comment) form.append('comment', input.comment);
      if (input.expiresAt) form.append('expires_at', input.expiresAt);
      return (await request<Record<string, unknown>>('/documents/upload', { method: 'POST', body: form })).data;
    },
    open: (id: string | number, name: string, inline: boolean) => openLoadDocument(id, name, inline),
  },
  invoices: resourceApi<Record<string, unknown>>('invoices'),
  accounting: {
    verificationEvidence: (company: number, document: number) => downloadAuthenticatedFile(`/accounting/${company}/verification-documents/${document}`, `dokaz-${document}`),
    print: (company: number, invoice: number) => openDocument(`/accounting/${company}/invoices/${invoice}/print`),
    workspaces: () => request<BusinessWorkspace[]>('/accounting/workspaces'),
    companies: () => request<Array<{ id: number; name: string; owner_user_id: number; membership_role?: string; can_manage_team?: boolean }>>('/accounting/companies'),
    get: <T = Record<string, unknown>>(company: number, path: string) => request<T>(`/accounting/${company}/${path}`),
    send: <T = Record<string, unknown>>(company: number, path: string, data: unknown, method = 'POST') =>
      request<T>(`/accounting/${company}/${path}`, { method, body: data instanceof FormData ? data : JSON.stringify(data) }),
  },
  invoiceItems: resourceApi<Record<string, unknown>>('invoice-items'),
  emailTemplates: resourceApi<Record<string, unknown>>('email-templates'),
  emailCampaigns: resourceApi<Record<string, unknown>>('email-campaigns'),
  usage: {
    mine: () => request<Record<string, unknown>>('/my-usage'),
  },
  subscriptionPackages: {
    ...resourceApi<Record<string, unknown>>('subscription-packages'),
    publicList: () => request<Record<string, unknown>[]>('/public-subscription-packages'),
  },
  subscriptions: {
    mine: () => request<(UserSubscription & Record<string, unknown>) | null>('/my-subscription'),
    select: (subscriptionPackageId: number) =>
      request<Record<string, unknown>>('/my-subscription', { method: 'POST', body: JSON.stringify({ subscription_package_id: subscriptionPackageId }) }),
    assign: (userId: number | string, data: Record<string, unknown>) =>
      request<Record<string, unknown>>(`/user-subscriptions/${userId}`, { method: 'POST', body: JSON.stringify(data) }),
    list: () => request<Record<string, unknown>[]>('/user-subscriptions'),
    remove: (id: number | string) => request<null>(`/user-subscriptions/${id}`, { method: 'DELETE' }),
  },
  payments: {
    list: () => request<Record<string, unknown>[]>('/payments'),
    checkout: (payload: { amount: number } | { subscription_package_id: number }) =>
      request<Record<string, unknown>>('/payments', { method: 'POST', body: JSON.stringify(payload) }),
  },
};
};

export const api = createApiClient();
export type ApiClient = ReturnType<typeof createApiClient>;
