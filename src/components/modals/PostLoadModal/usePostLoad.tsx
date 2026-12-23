import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  CircleDot,
  MapPin,
  Package,
  Plane,
  Ship,
  TrainFront,
  Truck,
  UserRound,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import { isCompanyOperationsRole } from '../../../lib/roles';
import { useWorkspace } from '../../workspace/useWorkspace';
import { useFormRecovery, restoreFormValue } from '../../../hooks/useFormRecovery';
import { linkedLastMileDraft, roadCargo } from './linkedRoadDraft';
import { lenaField, lenaFieldChoices, lenaOptionIcon } from '../../../lib/lenaCatalog';
import { lenaIcon } from '../../../lib/lenaIcons';
import { calculateVolume } from './volume';
import { publishText, type PublishDestination, type PublishVehicle } from './PublishPropery';
import { ui } from '../../../i18n';
import { localTimestampForApi } from '../../../lib/dates';
import { confirmAction, showSuccess } from '../../../lib/swal';
import { useOutsideClick } from '../../../hooks/useOutsideClick';
import { searchLocations } from '../../../services/locationSearch';
import { AI_DISPATCH_SUBJECT_PREFIX, api, ApiError, HsCodeMatch, LoadScanResult } from '../../../services/api';
import { customerOptionFromRecord } from '../../customer/CustomerSelect';
import { INVALID_FIELD_CLASS, describeApiErrors, stepForField, validateDraft, type ValidationIssues } from './validation';
import type { RoutePreviewStop } from '../../maps/RoutePreviewMap';
import { useRouteGeometry } from '../../maps/useRouteGeometry';
import { SEA_CONTAINER_TYPES } from '../../../data/seaContainers';
import { type ScanFieldPatch, resolveHsCodes } from '../scanFieldRows';
import { SEA_PAYMENT_TERMS_OPTIONS } from '../loadFormOptions';
import type {
  PostLoadModalProps,
  StepId,
  TransportType,
  ScannedDocument,
  LoadDraft,
  ContainerSelection,
  RouteStopDraft,
} from './types';
import { EQUIPMENT_COVERED_REQUIREMENTS, INITIAL_DRAFT, emptyRouteStop, isContainerTransport } from './types';
import {
  PRIMARY_STOP_FIELDS,
  routeStopsOf,
  stopPosition,
  stopsOfSide,
  withStopPatch,
  withStopsOfSide,
  type StopSide,
} from './routeStops';
import { placeTypeIcon } from './placeTypeIcon';
import type { EquipmentCoveredRequirement } from './types';
import {
  toApiDateTime,
  fromApiDateTime,
  fromApiWeightKg,
  packagingFromApi,
  toApiWeightKg,
  buildLoadPayload,
  buildDraftPayload,
  buildWarehouseLoadPayload,
  routePosition,
  estimatedDrivingDistanceKm,
} from './payload';
import type { OwnedWarehouse } from './WarehouseFormFields';
import { LoadLabel } from './LoadLabel';

// One load_stops row as an editable stop. Only the added stops go through this - stop 1 of each
// side is spread across the draft's flat pickup*/delivery* fields instead.
const routeStopFromRecord = (record: Record<string, unknown>): RouteStopDraft => {
  const from = fromApiDateTime(record.window_starts_at);
  const to = fromApiDateTime(record.window_ends_at);
  return {
    placeType: String(record.place_type || 'Warehouse'),
    city: String(record.city || ''),
    postalCode: String(record.postal_code || ''),
    country: String(record.country_code || 'BA'),
    address: String(record.address || ''),
    port: String(record.port || ''),
    airport: String(record.airport || ''),
    latitude: String(record.latitude ?? ''),
    longitude: String(record.longitude ?? ''),
    date: from.date,
    dateTo: to.date,
    timeFrom: from.time,
    timeTo: to.time,
  };
};

export const STEPS: Array<{ id: StepId; icon: typeof MapPin }> = [
  { id: 'cargo', icon: Package },
  { id: 'route', icon: MapPin },
  { id: 'contact', icon: UserRound },
  { id: 'review', icon: CheckCircle2 },
];

// Which AI-refillable fields (the ones wrapped in fieldLabel(...) below) live under each step, so
// the sidebar can show a per-step count instead of only the one global aiFieldCount badge.
const STEP_AI_FIELDS: Record<StepId, Array<keyof ScanFieldPatch & keyof LoadDraft>> = {
  route: [
    'pickupCountry',
    'pickupCity',
    'pickupPostalCode',
    'pickupDate',
    'deliveryCountry',
    'deliveryCity',
    'deliveryPostalCode',
    'deliveryDate',
  ],
  cargo: [
    'consignee',
    'loadTitle',
    'lengthM',
    'weightKg',
    'pallets',
    'volumeM3',
    'widthM',
    'heightM',
    'temperatureControlled',
    'vehicleType',
    'bodyTypes',
  ],
  contact: ['contactName', 'contactEmail', 'contactPhone', 'budget', 'freightCurrency', 'paymentDeferred', 'incoterm', 'notes'],
  review: ['bookingReference'],
};

export const usePostLoad = ({
  isOpen,
  onClose,
  lang,
  opsCompanyId,
  editLoadId = null,
  onSaved,
  initialPrefill = null,
  lockedTransportType = null,
  onOpenLenaAI,
  sourceConversationId = null,
  initialDraftId = null,
  onDraftConversationCreated,
  crmDocumentId = null,
  crmQuoteVersionId = null,
  crmCompanyId = null,
}: PostLoadModalProps) => {
  const [opsKind, setOpsKind] = useState('order');
  const opsLabel =
    opsKind === 'inquiry'
      ? lang === 'de'
        ? 'Anfrage speichern'
        : ['bs', 'hr', 'sr'].includes(lang)
          ? 'Sačuvaj upit'
          : 'Save inquiry'
      : lang === 'de'
        ? 'Auftrag erstellen'
        : ['bs', 'hr', 'sr'].includes(lang)
          ? 'Kreiraj nalog'
          : 'Create order';
  // A load opened from a CRM offer keeps that link, so the CRM stage can follow the shipment and its work order.
  const originalRecordHash = useRef<string | undefined>(undefined);
  const publishedLoadId = useRef<string | number | null>(null);
  const crmLink =
    crmDocumentId && !editLoadId
      ? {
          crm_document_id: crmDocumentId,
          crm_quote_version_id: crmQuoteVersionId,
          ...(crmCompanyId ? { crm_workspace_id: crmCompanyId } : {}),
        }
      : {};
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const transportOptions = [
    {
      id: 'road' as const,
      label: u('postLoadModal.transport.road', ''),
      icon: Truck,
    },
    {
      id: 'air' as const,
      label: u('postLoadModal.transport.air', ''),
      icon: Plane,
    },
    {
      id: 'sea' as const,
      label: u('postLoadModal.transport.sea', ''),
      icon: Ship,
    },
    {
      id: 'rail' as const,
      label: u('postLoadModal.transport.rail', ''),
      icon: TrainFront,
    },
    {
      id: 'warehouse' as const,
      label: u('postLoadModal.transport.warehouse', ''),
      icon: Warehouse,
    },
  ];
  // What each transport type can be booked as, and how it can be loaded: both lists live in the
  // LenaAI catalog, which is also what the guided chat offers for these two steps.
  const shipmentTypeOptions = (transport: TransportType) =>
    transport === 'warehouse' ? [] : lenaFieldChoices(lang, 'cargoType', transport).map((choice) => choice.value);
  const loadingEquipmentOptions = (transport: TransportType) =>
    lenaFieldChoices(lang, 'loadingEquipment', transport).map((choice) => choice.value);
  // True when the picker above already offers an option that says the same thing, in which case the
  // requirement toggle is a duplicate and is not rendered.
  const equipmentCovers = (requirement: EquipmentCoveredRequirement) =>
    EQUIPMENT_COVERED_REQUIREMENTS[requirement].some((option) => loadingEquipmentOptions(draft.transportType).includes(option));
  const [step, setStep] = useState<StepId>('cargo');
  const contentScrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    contentScrollRef.current?.scrollTo({ top: 0 });
  }, [step]);
  const [draft, setDraft] = useState<LoadDraft>(() =>
    lockedTransportType ? { ...INITIAL_DRAFT, transportType: lockedTransportType } : INITIAL_DRAFT
  );
  const activeTransportOption = transportOptions.find((option) => option.id === draft.transportType);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingExisting, setIsLoadingExisting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  // Which stop the full-screen address picker is currently choosing a point for - the side plus
  // its position on that side, since either column can hold several stops.
  const [addressMap, setAddressMap] = useState<{ side: StopSide; index: number } | null>(null);
  const [packagingOpen, setPackagingOpen] = useState(false);
  const [areaMapOpen, setAreaMapOpen] = useState(false);
  // The draft as it stood when a submit was rejected, kept alongside the fields that were
  // rejected: a field stops being outlined the moment its value changes, no matter which control
  // changed it (typing, the map picker, an AI refill), without any per-field bookkeeping.
  const [rejected, setRejected] = useState<{ fields: Array<keyof LoadDraft>; draft: LoadDraft } | null>(null);
  const [routeMapOpen, setRouteMapOpen] = useState(false);
  const [dropzoneOpen, setDropzoneOpen] = useState(false);
  const [scannedDocuments, setScannedDocuments] = useState<ScannedDocument[]>([]);
  const [viewingDocId, setViewingDocId] = useState<string | null>(null);
  const [aiFilledPatch, setAiFilledPatch] = useState<ScanFieldPatch>({});
  const [hsSearching, setHsSearching] = useState(false);
  const [hsSuggestions, setHsSuggestions] = useState<HsCodeMatch[]>([]);
  // Purely a live search query for the "Vrsta robe" HS-code box, cleared after every pick - it
  // never gets submitted or saved anywhere, so it has no business living in draft/ScanFieldPatch.
  const [hsQuery, updateHsQuery] = useState('');
  const hsRequest = useRef(0);
  const setHsQuery = (value: string, keepMatches = false) => {
    // A late lookup must not reopen the list after a pick or replace newer matches.
    hsRequest.current++;
    updateHsQuery(value);
    if (!keepMatches) setHsSuggestions([]);
    setHsSearching(false);
  };
  const [draftId, setDraftId] = useState<string | number | null>(initialDraftId);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<Date | null>(null);
  const { user: currentUser, companyId, workspaceId } = useWorkspace();
  const [addWarehouseOpen, setAddWarehouseOpen] = useState(false);
  const [ownedWarehouses, setOwnedWarehouses] = useState<OwnedWarehouse[]>([]);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishDestination, setPublishDestination] = useState<PublishDestination>('exchange');
  const [publishVehicles, setPublishVehicles] = useState<PublishVehicle[]>([]);
  const [publishVehicleId, setPublishVehicleId] = useState('');
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [publishResourcesLoading, setPublishResourcesLoading] = useState(true);
  const [publishResourcesError, setPublishResourcesError] = useState(false);
  const [publishResourcesVersion, setPublishResourcesVersion] = useState(0);
  const [publishLastMile, setPublishLastMile] = useState(false);
  const publicationLock = useRef(false);
  const receiptLoad = useRef<Record<string, unknown> | null>(null);
  useEffect(() => {
    if (!isOpen || !currentUser) return undefined;
    let cancelled = false;
    setPublishResourcesLoading(true);
    setPublishResourcesError(false);
    void Promise.all([api.warehouse.overview({ company_id: companyId }), api.vehicles.list({ per_page: 500 })])
      .then(([response, vehicles]) => {
        if (cancelled) return;
        const rows = Array.isArray(response.data.warehouses) ? response.data.warehouses : [];
        setOwnedWarehouses(
          rows
            .map((row) => ({
              id: Number(row.id),
              name: String(row.name || `#${row.id}`),
              city: String(row.city || ''),
              countryCode: String(row.country_code || ''),
              address: String(row.address || ''),
              latitude: String(row.latitude ?? ''),
              longitude: String(row.longitude ?? ''),
            }))
            .filter((row) => row.id > 0)
        );
        setPublishVehicles(
          vehicles.data
            .filter((row) =>
              isCompanyOperationsRole(currentUser.role?.name)
                ? Number(row.company_id) === companyId || (!row.company_id && Number(row.owner_user_id) === currentUser.id)
                : Number(row.owner_user_id) === currentUser.id ||
                  companyId === Number(row.company_id) ||
                  Number(row.assigned_driver_user_id) === currentUser.id ||
                  (Array.isArray(row.permitted_users) && row.permitted_users.some((user) => Number(user.id) === currentUser.id))
            )
            .filter(
              (row) =>
                !row.dispatch_blocked && ['active', 'available', 'idle', 'in_use', 'depot'].includes(String(row.status || 'available'))
            )
            .map((row) => ({ id: Number(row.id), name: String(row.registration_number || row.name || row.id) }))
        );
      })
      .catch(() => {
        if (!cancelled) setPublishResourcesError(true);
      })
      .finally(() => {
        if (!cancelled) setPublishResourcesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, currentUser, companyId, publishResourcesVersion]);
  const hsSearchRef = useRef<HTMLDivElement>(null);
  useOutsideClick(hsSearchRef, () => setHsSuggestions([]), hsSuggestions.length > 0);

  const selectOwnedWarehouse = (warehouse: OwnedWarehouse) => {
    setPublishDestination('warehouse');
    setDraft((current) => ({
      ...current,
      storageTarget: 'own',
      warehouseId: String(warehouse.id),
      warehouseName: warehouse.name,
      ...(current.transportType === 'warehouse'
        ? {
            deliveryPlaceType: 'Warehouse',
            deliveryCity: warehouse.city,
            deliveryCountry: warehouse.countryCode,
            deliveryAddress: warehouse.address,
            deliveryLatitude: warehouse.latitude,
            deliveryLongitude: warehouse.longitude,
          }
        : {}),
    }));
  };

  const selectPublishDestination = (destination: PublishDestination) => {
    if (receiptLoad.current) return;
    setPublishDestination(destination);
    setDraft((current) => ({ ...current, storageTarget: destination === 'warehouse' ? 'own' : 'exchange' }));
  };

  useEffect(() => {
    if (isOpen) return;
    setPublishOpen(false);
    setPublishDestination('exchange');
    setPublishVehicleId('');
    setPublishLastMile(false);
    receiptLoad.current = null;
  }, [isOpen]);

  const resetDraftState = () => {
    setPublishOpen(false);
    setPublishDestination('exchange');
    setPublishVehicleId('');
    receiptLoad.current = null;
    setStep('cargo');
    // A locked mode is what the form opens as, so it survives the reset the way the blank draft does.
    setDraft(lockedTransportType ? { ...INITIAL_DRAFT, transportType: lockedTransportType } : INITIAL_DRAFT);
    setSubmitError('');
    setScannedDocuments([]);
    setViewingDocId(null);
    setAiFilledPatch({});
    setHsQuery('');
    setRejected(null);
  };

  useEffect(() => {
    if (!isOpen) {
      resetDraftState();
      setDraftId(null);
      setDraftSavedAt(null);
    } else {
      setDraftId(initialDraftId);
      if (lockedTransportType) setDraft((current) => ({ ...current, transportType: lockedTransportType }));
    }
  }, [isOpen, lockedTransportType]);

  // Show when the draft was actually last saved as soon as the modal opens with an existing
  // draft, not just after the user manually saves in this session - mirrors LenaLoadCanvas.tsx.
  useEffect(() => {
    if (!draftId) return undefined;
    let cancelled = false;
    void api.loadDrafts
      .get(draftId)
      .then((response) => {
        if (cancelled) return;
        const updatedAt = response.data.updated_at;
        if (typeof updatedAt === 'string') {
          const parsed = new Date(updatedAt);
          if (!Number.isNaN(parsed.getTime())) setDraftSavedAt(parsed);
        }
      })
      .catch(() => {
        // Non-critical - the button just won't show an initial timestamp.
      });
    return () => {
      cancelled = true;
    };
  }, [draftId]);

  useEffect(() => {
    if (!isOpen || editLoadId || !initialPrefill) return;
    setDraft((current) => ({
      ...current,
      ...initialPrefill,
      transportType: lockedTransportType ?? initialPrefill.transportType ?? current.transportType,
    }));
    setAiFilledPatch((current) => ({ ...current, ...initialPrefill }));
  }, [editLoadId, initialPrefill, isOpen, lockedTransportType]);

  const applyScan = (result: LoadScanResult, imageDataUrl: string | null, patch: ScanFieldPatch) => {
    setDraft((prev) => ({ ...prev, ...patch, transportType: lockedTransportType ?? patch.transportType ?? prev.transportType }));
    setAiFilledPatch((prev) => ({ ...prev, ...patch }));
    setScannedDocuments((prev) => {
      const next = [...prev, { id: `scan-${Date.now()}`, imageDataUrl, result }];
      try {
        window.localStorage.setItem(`prefillJson${next.length}`, JSON.stringify(patch));
      } catch {
        // Local storage may be unavailable (private browsing, quota) - prefill still applied in-memory.
      }
      return next;
    });
    setDropzoneOpen(false);
  };

  const viewingDocument = scannedDocuments.find((doc) => doc.id === viewingDocId) || null;

  useEffect(() => {
    if (!isOpen || !editLoadId) return;
    setIsLoadingExisting(true);
    setSubmitError('');
    api.loads
      .get(editLoadId)
      .then(async (response) => {
        const record = response.data;
        originalRecordHash.current = String(record.draft_record_hash || '') || undefined;
        const stops = Array.isArray(record.stops) ? (record.stops as Array<Record<string, unknown>>) : [];
        // A road load can carry several of each; stop 1 of a side fills the flat fields the whole
        // app reads as origin and destination, and the rest come back as the added stops they were.
        const pickupStopRecords = stops.filter((item) => item.type === 'pickup');
        const deliveryStopRecords = stops.filter((item) => item.type === 'delivery');
        const pickup = pickupStopRecords[0] || {};
        const delivery = deliveryStopRecords[0] || {};
        const pickupStart = fromApiDateTime(pickup.window_starts_at);
        const pickupEnd = fromApiDateTime(pickup.window_ends_at);
        const deliveryStart = fromApiDateTime(delivery.window_starts_at);
        const deliveryEnd = fromApiDateTime(delivery.window_ends_at);
        const contact = (record.contact || {}) as Record<string, unknown>;
        const supplier = (contact.supplier || {}) as Record<string, unknown>;
        const consignee =
          record.consignee && typeof record.consignee === 'object'
            ? customerOptionFromRecord(record.consignee as Record<string, unknown>)
            : null;
        const terms = String(record.payment_terms || '');
        // Only the bare code is persisted per HS entry (see stripHsCodesForPayload) - re-resolve the
        // full catalog details here so the chip UI has category names/icons to show.
        const rawHsCodes = Array.isArray(record.hs_codes) ? (record.hs_codes as HsCodeMatch[]) : [];
        const hsCodes = await resolveHsCodes(rawHsCodes, lang);
        setHsQuery('');
        setDraft({
          ...INITIAL_DRAFT,
          extraPickups: pickupStopRecords.slice(1).map(routeStopFromRecord),
          extraDeliveries: deliveryStopRecords.slice(1).map(routeStopFromRecord),
          consignee,
          bookingReference: String(record.booking_reference || ''),
          transportType: (record.transport_type as TransportType) || 'road',
          pickupPlaceType: String(pickup.place_type || INITIAL_DRAFT.pickupPlaceType),
          pickupCity: String(pickup.city || ''),
          pickupPostalCode: String(pickup.postal_code || ''),
          pickupCountry: String(pickup.country_code || 'BA'),
          pickupAddress: String(pickup.address || ''),
          pickupPort: String(pickup.port || ''),
          pickupAirport: String(pickup.airport || ''),
          pickupLatitude: String(pickup.latitude || ''),
          pickupLongitude: String(pickup.longitude || ''),
          pickupDate: pickupStart.date,
          pickupDateTo: pickupEnd.date,
          pickupTimeFrom: pickupStart.time,
          pickupTimeTo: pickupEnd.time,
          deliveryPlaceType: String(delivery.place_type || INITIAL_DRAFT.deliveryPlaceType),
          deliveryCity: String(delivery.city || record.warehouse_city || ''),
          deliveryPostalCode: String(delivery.postal_code || ''),
          deliveryCountry: String(delivery.country_code || record.warehouse_country_code || 'BA'),
          deliveryAddress: String(delivery.address || record.warehouse_address || ''),
          deliveryPort: String(delivery.port || ''),
          deliveryAirport: String(delivery.airport || ''),
          deliveryLatitude: String(delivery.latitude || record.warehouse_latitude || ''),
          deliveryLongitude: String(delivery.longitude || record.warehouse_longitude || ''),
          deliveryRadiusKm: String(record.warehouse_radius_km || delivery.radius_km || INITIAL_DRAFT.deliveryRadiusKm),
          deliveryDate: deliveryStart.date || String(record.storage_start_date || '').slice(0, 10),
          deliveryDateTo: deliveryEnd.date || String(record.storage_end_date || '').slice(0, 10),
          deliveryTimeFrom: deliveryStart.time,
          deliveryTimeTo: deliveryEnd.time,
          transitDays: String(record.transit_days || ''),
          dimensionScope: record.dimension_scope === 'per_unit' ? 'per_unit' : 'overall',
          loadTitle: String(record.title || ''),
          cargoType: String(record.cargo_type || 'FTL'),
          goodsType: String(record.goods_type || 'General'),
          hsCodes,
          customsDocuments: Array.isArray(record.customs_documents) ? (record.customs_documents as LoadDraft['customsDocuments']) : [],
          weightKg: fromApiWeightKg(record.weight_kg),
          pallets: String(record.pallets || ''),
          quantityMeasure: String(record.quantity_measure || ''),
          extraPackaging: packagingFromApi(record.extra_packaging),
          lengthM: String(record.length_m || ''),
          widthM: String(record.width_m || ''),
          heightM: String(record.height_m || ''),
          volumeM3: String(record.volume_m3 || ''),
          declaredValue: String(record.declared_value || ''),
          budget: String(record.budget || ''),
          freightCurrency: String(record.currency || 'EUR'),
          shipmentValueCurrency: String(record.shipment_value_currency || record.currency || 'EUR'),
          paymentDueDays: String(record.payment_due_days || ''),
          paymentDeferred: terms === 'deferred',
          seaPaymentTerms: SEA_PAYMENT_TERMS_OPTIONS.includes(terms) ? terms : '',
          incoterm: String(record.incoterms || ''),
          loadingEquipment: Array.isArray(record.handling_requirements)
            ? record.handling_requirements.map(String)
            : Array.isArray(record.loading_methods)
              ? record.loading_methods.map(String)
              : [],
          vehicleType: String(record.vehicle_type || INITIAL_DRAFT.vehicleType),
          characteristics: Array.isArray(record.characteristics) ? record.characteristics.map(String) : [],
          specialRequirements: Array.isArray(record.special_requirements) ? record.special_requirements.map(String) : [],
          deliveryProof: String(record.delivery_proof || ''),
          temperatureControlled: record.temperature_min != null || record.temperature_max != null,
          temperatureMin: String(record.temperature_min ?? ''),
          temperatureMax: String(record.temperature_max ?? ''),
          containerSelections: Array.isArray(record.container_selections)
            ? (record.container_selections as Array<Record<string, unknown>>).map((row) => ({
                type: String(row.type || ''),
                quantity: String(row.quantity ?? '1'),
              }))
            : [],
          blType: String(record.bl_type || ''),
          dgUnNumber: String(record.dg_un_number || ''),
          dgImoClass: String(record.dg_imo_class || ''),
          dgPackingGroup: String(record.dg_packing_group || ''),
          dgProperShippingName: String(record.dg_proper_shipping_name || ''),
          warehouseEquipment: Array.isArray(record.handling_equipment) ? record.handling_equipment.map(String) : [],
          warehouseStorageType: String(record.storage_type || INITIAL_DRAFT.warehouseStorageType),
          warehouseStartDate: String(record.storage_start_date || '').slice(0, 10),
          warehouseEndDate: String(record.storage_end_date || '').slice(0, 10),
          warehouseIsOngoing: Boolean(record.is_storage_ongoing),
          warehouseTemperatureMin: String(record.temperature_min ?? ''),
          warehouseTemperatureMax: String(record.temperature_max ?? ''),
          warehouseRequiresCustomsBonded: Boolean(record.requires_customs_bonded),
          warehouseRequiresRacking: Boolean(record.requires_racking),
          warehouseRequiresInsurance: Boolean(record.insurance_required),
          warehouseRequiresSecurity: Boolean(record.requires_security),
          warehouseRateUnit: String(record.rate_unit || INITIAL_DRAFT.warehouseRateUnit),
          warehouseFoodPharma: Boolean(record.requires_food_grade),
          warehouseFragile: Boolean(record.is_fragile),
          oogInGauge: String(record.oog_in_gauge || ''),
          oogLengthM: String(record.oog_length_m ?? ''),
          oogWidthM: String(record.oog_width_m ?? ''),
          oogHeightM: String(record.oog_height_m ?? ''),
          oogWeightKg: String(record.oog_weight_kg ?? ''),
          requiresAdr: Boolean(record.requires_adr),
          requiresTailLift: Boolean(record.requires_tail_lift),
          tollRoadsIncluded: Boolean(record.toll_roads_included),
          ferryIncluded: Boolean(record.ferry_included),
          cmrRequired: record.cmr_required == null ? true : Boolean(record.cmr_required),
          palletExchangeRequired: Boolean(record.pallet_exchange_required),
          customsRequired: Boolean(record.customs_required),
          insuranceRequired: Boolean(record.insurance_required),
          certificationRequired: Boolean(record.certification_required),
          inspectionServicesRequired: Boolean(record.inspection_services_required),
          mustBeTrackable: Boolean(record.must_be_trackable),
          urgent: Boolean(record.is_urgent),
          receivePriceProposals: record.is_negotiable == null ? true : Boolean(record.is_negotiable),
          bodyTypes: Array.isArray(record.body_types) ? record.body_types.map(String) : [],
          notes: String(record.notes || ''),
          internalComments: String(record.internal_comments || ''),
          externalComments: String(record.external_comments || ''),
          supplierName: String(supplier.name || ''),
          supplierEmail: String(supplier.email || ''),
          supplierPhone: String(supplier.phone || ''),
          supplierMobile: String(supplier.mobile || ''),
          supplierFax: String(supplier.fax || ''),
          contactName: String(contact.name || ''),
          contactPhone: String(contact.phone || ''),
          contactMobile: String(contact.mobile || ''),
          contactEmail: String(contact.email || ''),
          contactFax: String(contact.fax || ''),
        });
      })
      .catch((error) => setSubmitError(error instanceof Error ? error.message : u('postLoadModal.loadFetchError', '')))
      .finally(() => setIsLoadingExisting(false));
  }, [editLoadId, isOpen]);

  const stepIndex = STEPS.findIndex((item) => item.id === step);
  const pickupRoutePosition = routePosition(draft.pickupLatitude, draft.pickupLongitude);
  const deliveryRoutePosition = routePosition(draft.deliveryLatitude, draft.deliveryLongitude);
  // Every stop of the route in driving order. A road load can collect and drop at several
  // addresses, so what used to be one pickup and one delivery is now whatever the two columns hold.
  const routeStops = routeStopsOf(draft);
  const pickupStops = stopsOfSide(draft, 'pickup');
  const deliveryStops = stopsOfSide(draft, 'delivery');
  // How a stop is named wherever the route is summarised: a single pickup is still the origin and a
  // single delivery the destination, while a multi-stop side numbers its stops the way its cards do.
  const routeStopName = (side: StopSide, index: number) => {
    const total = side === 'pickup' ? pickupStops.length : deliveryStops.length;
    if (side === 'pickup') {
      return total > 1 ? `${u('postLoadModal.pickupBlock', '')} ${index + 1}` : u('postLoadModal.origin', '');
    }
    return total > 1 ? `${u('postLoadModal.deliveryBlock', '')} ${index + 1}` : u('postLoadModal.destination', '');
  };
  // Only stops that have been geocoded can be drawn or measured; the rest are still being typed.
  const routeMapStops: Array<RoutePreviewStop & { side: StopSide }> = routeStops.flatMap(({ stop, side, index }) => {
    const position = stopPosition(stop);
    if (!position) return [];
    return [
      {
        label: stop.address || stop.city || stop.port || stop.airport || routeStopName(side, index),
        position,
        kind: side,
        // Marked by what kind of place it is, the same icon its card and the route timeline show.
        icon: placeTypeIcon(stop.placeType, side === 'pickup' ? MapPin : Truck),
        side,
      },
    ];
  });
  // Whichever stop the full-screen address picker was opened from, so it can start on that point.
  const addressMapStop = addressMap ? (stopsOfSide(draft, addressMap.side)[addressMap.index] ?? null) : null;
  // Set while a stop named only by city is being geocoded, which the distance stripe waits out.
  const [recalculatingRoute, setRecalculatingRoute] = useState(false);
  useFormRecovery(
    {
      module: 'loads',
      formKey: 'PostLoadModal',
      recordKey: String(editLoadId || initialDraftId || 'new'),
      companyId: opsCompanyId || crmCompanyId || workspaceId || undefined,
      resource: 'loads',
      resourceId: Number(editLoadId) || undefined,
      baseVersion: originalRecordHash.current,
      submitPaths: [`^/loads(?:/${editLoadId})?$`, `^/accounting/${opsCompanyId}/ops/orders$`],
    },
    { opsKind, step, draft, scannedDocuments, draftId, publishDestination, publishVehicleId, publishLastMile },
    (recovered) => {
      setOpsKind((previous: any) => restoreFormValue(previous, recovered.opsKind));
      setStep((previous: any) => restoreFormValue(previous, recovered.step));
      setDraft((previous: any) => restoreFormValue(previous, recovered.draft));
      setScannedDocuments((previous: any) => restoreFormValue(previous, recovered.scannedDocuments));
      setDraftId((previous: any) => restoreFormValue(previous, recovered.draftId));
      setPublishDestination((previous: any) => restoreFormValue(previous, recovered.publishDestination));
      setPublishVehicleId((previous: any) => restoreFormValue(previous, recovered.publishVehicleId));
      setPublishLastMile((previous: any) => restoreFormValue(previous, recovered.publishLastMile));
    },
    { active: isOpen, scopeReady: !isLoadingExisting }
  );

  // The whole trip as the crow flies, leg by leg, with a detour factor on top. It is arithmetic
  // over coordinates, so it is instant and always available - but it is not a road.
  const straightLineDistanceKm =
    pickupRoutePosition && deliveryRoutePosition && routeMapStops.length >= 2
      ? routeMapStops
          .slice(1)
          .reduce((total, entry, index) => total + estimatedDrivingDistanceKm(routeMapStops[index].position, entry.position), 0)
      : null;
  // Anything that travels by road should be measured on one. The preview map already asks the
  // router for the line it draws, and the same answer carries the distance actually driven - which
  // is the figure the full-screen map has always shown, and the one the estimate above disagreed
  // with. Air keeps the straight line, because that is what an aircraft flies, and a storage
  // request has no leg of its own - it names a warehouse, not a trip to one.
  const drivesOnRoads = draft.transportType === 'road';
  const drivenRoute = useRouteGeometry(
    routeMapStops.map((entry) => entry.position),
    step === 'route' && drivesOnRoads && routeMapStops.length >= 2
  );
  // The router is a best-effort public service: when it cannot answer, the estimate still does.
  const routeDistanceKm = drivesOnRoads && drivenRoute.distanceKm !== null ? drivenRoute.distanceKm : straightLineDistanceKm;
  // Nothing is shown while the real distance is on its way, rather than a number that then jumps.
  const measuringRoute = recalculatingRoute || (drivesOnRoads && drivenRoute.loading);

  // AI prefill often only gives city/address text, not coordinates, so the distance stripe has
  // nothing to compute from. Geocode the missing side(s) once when the Route step is opened -
  // never when a real coordinate is already present, and not on every keystroke while editing.
  useEffect(() => {
    if (step !== 'route') return;
    // Every stop named by city but not yet placed - added stops included, so a multi-drop route is
    // measured and drawn end to end rather than skipping over the ones typed by hand.
    const pending = routeStopsOf(draft).filter(({ stop }) => !stopPosition(stop) && stop.city.trim() !== '');
    if (pending.length === 0) return;

    let cancelled = false;
    setRecalculatingRoute(true);
    (async () => {
      try {
        for (const { stop, side, index } of pending) {
          if (cancelled) break;
          const query = [stop.address, stop.city, stop.country].filter(Boolean).join(', ');
          const [result] = await searchLocations(query).catch(() => []);
          if (result && !cancelled) {
            setDraft((current) =>
              withStopPatch(current, side, index, { latitude: String(result.latitude), longitude: String(result.longitude) })
            );
          }
        }
      } finally {
        if (!cancelled) setRecalculatingRoute(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // Only re-run when the step is (re-)opened, not on every keystroke in a stop's fields.
  }, [step]);
  const stepCompletion = useMemo<Record<StepId, boolean>>(
    () => ({
      // A storage request has no pickup to fill in, and picking one of your own warehouses is what
      // makes its destination complete.
      route:
        draft.transportType === 'warehouse'
          ? Boolean(draft.deliveryCity && draft.deliveryDate && (draft.storageTarget !== 'own' || draft.warehouseId))
          : Boolean(draft.pickupCity && draft.pickupDate && draft.deliveryCity && draft.deliveryDate),
      cargo: Boolean(
        (draft.transportType === 'warehouse' || draft.consignee) &&
        draft.transportType &&
        draft.loadTitle.trim() &&
        Number(draft.weightKg) > 0 &&
        Number(draft.lengthM) > 0
      ),
      // Payment moved onto the contact step, so a priced-and-incotermed load is what marks it done
      // alongside a reachable contact. vehicleType is deliberately not part of the cargo rule: it
      // defaults to 'Box Truck' in INITIAL_DRAFT, so it is truthy before the user touches anything.
      contact: Boolean(
        draft.supplierName?.trim() &&
        draft.supplierEmail?.trim() &&
        draft.supplierPhone?.trim() &&
        draft.contactName &&
        (draft.contactPhone || draft.contactMobile || draft.contactEmail) &&
        (draft.receivePriceProposals || draft.budget) &&
        draft.incoterm
      ),
      review: true,
    }),
    [draft]
  );

  const setField = <K extends keyof LoadDraft>(key: K, value: LoadDraft[K]) => {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      // Storage publication and the draft editor read the same insurance answer under different keys.
      if (key === 'warehouseRequiresInsurance') next.insuranceRequired = next.warehouseRequiresInsurance;
      if (
        ['lengthM', 'widthM', 'heightM', 'dimensionScope'].includes(key) ||
        (key === 'pallets' && next.dimensionScope === 'overall')
      ) {
        next.volumeM3 = calculateVolume(next) ?? '';
      }
      return next;
    });
  };

  const invalidFields = useMemo(
    () => new Set(rejected ? rejected.fields.filter((field) => draft[field] === rejected.draft[field]) : []),
    [draft, rejected]
  );
  // Outlines the control(s) inside a field wrapper in red. Passed the draft fields that feed the
  // control, since one message can cover two inputs (a date and its time, say).
  const invalidClass = (...fields: Array<keyof LoadDraft>) =>
    fields.some((field) => invalidFields.has(field)) ? 'load-field-error ' + INVALID_FIELD_CLASS : '';

  // A rejected submission may land on a field below the fold, especially on mobile.
  useEffect(() => {
    if (!rejected) return;
    const target = contentScrollRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], .load-field-error');
    target?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [rejected]);

  const rejectSubmit = (issues: ValidationIssues) => {
    setSubmitError(issues.message);
    setRejected({ fields: issues.fields, draft });
    const failingStep = issues.fields.map(stepForField).find(Boolean);
    if (failingStep) setStep(failingStep);
  };

  const rejectFromApi = (error: unknown, fallbackMessage: string) => {
    if (!(error instanceof ApiError)) {
      setSubmitError(fallbackMessage);
      return;
    }
    // The API names a stop by its index in the payload, which only says which card it is once it
    // is known how many pickups came before the deliveries.
    // A storage request travels as its single warehouse stop, with no pickup ahead of it.
    const described = describeApiErrors(
      u,
      error.errors,
      draft.transportType === 'warehouse'
        ? { pickupCount: 0, deliveryCount: 1 }
        : {
            pickupCount: draft.extraPickups.length + 1,
            deliveryCount: draft.extraDeliveries.length + 1,
          }
    );
    rejectSubmit({ message: described.message || error.message, fields: described.fields });
    if (!receiptLoad.current && described.fields.some((field) => field !== 'warehouseId')) setPublishOpen(false);
  };

  const aiFieldCount = Object.keys(aiFilledPatch).length;

  const isAiField = (key: keyof ScanFieldPatch) => aiFilledPatch[key] !== undefined;

  // A storage request's Route step shows no pickup, so an AI-filled pickup field must not be
  // counted there - the badge would promise fields the step has nowhere to show.
  const countsAsAiField = (key: keyof ScanFieldPatch) =>
    isAiField(key) && !(draft.transportType === 'warehouse' && String(key).startsWith('pickup'));

  const aiFieldCountByStep = useMemo(
    () =>
      Object.fromEntries(
        (Object.keys(STEP_AI_FIELDS) as StepId[]).map((id) => [id, STEP_AI_FIELDS[id].filter((key) => countsAsAiField(key)).length])
      ) as Record<StepId, number>,
    [aiFilledPatch, draft.transportType]
  );

  const reprefillField = async <K extends keyof ScanFieldPatch & keyof LoadDraft>(key: K) => {
    const aiValue = aiFilledPatch[key];
    if (aiValue === undefined) return;
    const confirmed = await confirmAction({
      title: u('postLoadModal.confirmRefillTitle', ''),
      text: u('postLoadModal.confirmRefillText', ''),
      confirmText: u('postLoadModal.confirmRefillButton', ''),
    });
    if (!confirmed) return;
    setField(key, aiValue as LoadDraft[K]);
  };

  // Label, tooltip question and placeholder all come from the LenaAI catalog's definition of the
  // field (backend/resources/lena/schema.json), so the form and the guided chat never hold two
  // copies of the same wording.
  const titleLabel = opsCompanyId
    ? lang === 'de' ? 'Auftrags- oder Anfragetitel' : ['bs', 'hr', 'sr'].includes(lang) ? 'Naziv naloga / upita' : 'Order / inquiry title'
    : u('postLoadModal.loadTitleLabel', '');
  const fieldLabel = (key: keyof ScanFieldPatch & keyof LoadDraft, labelKey?: string) => (
    <LoadLabel
      ai={isAiField(key)}
      required={
        ['loadTitle', 'pickupCity', 'deliveryCity'].includes(key) || (key === 'weightKg' && draft.transportType !== 'warehouse')
      }
      question={lenaField(lang, key)?.question}
      title={u('postLoadModal.aiRefillHint', '')}
      onReprefill={() => void reprefillField(key)}
    >
      {key === 'loadTitle' ? titleLabel : labelKey ? u(labelKey, '') : (lenaField(lang, key)?.label ?? '')}
    </LoadLabel>
  );
  /** What a filled-in answer for this field looks like - the form shows it as the placeholder. */
  const fieldExample = (field: string) => lenaField(lang, field)?.example ?? '';
  const fieldTitle = (field: string) => lenaField(lang, field)?.label ?? '';
  const optionIcon = (option: string, fallback: LucideIcon = CircleDot) => lenaIcon(lenaOptionIcon(option), fallback);
  /** The values a field's own picker offers for the transport type this draft is on. */
  const fieldChoices = (field: string) => lenaFieldChoices(lang, field, draft.transportType);
  const fieldOptions = (field: string, icon: LucideIcon) =>
    fieldChoices(field).map((choice) => ({ value: choice.value, label: choice.label, icon }));
  // The icon a stop is marked with is presentation, so it stays here; a rail leg is drawn as a
  // train where sea draws a ship, even though both save the same leg value.
  const placeTypeChoices = (field: 'pickupPlaceType' | 'deliveryPlaceType') =>
    fieldChoices(field).map((choice) => ({
      ...choice,
      icon:
        draft.transportType === 'rail' && choice.value === 'Port to Port'
          ? TrainFront
          : placeTypeIcon(choice.value, choice.value.includes('Door') ? Truck : MapPin),
    }));

  // A stop card asks for its labels by the stop's own field name. Stop 1 of a side maps back onto
  // a draft field LenaAI may have filled, so it keeps the AI-refill marker; added stops have no
  // draft field behind them and get a plain label.
  const stopFieldLabel = (side: StopSide, index: number, field: keyof RouteStopDraft) =>
    index === 0 ? (
      fieldLabel(PRIMARY_STOP_FIELDS[side][field] as keyof ScanFieldPatch & keyof LoadDraft)
    ) : (
      <LoadLabel required={field === 'city'}>{fieldTitle(PRIMARY_STOP_FIELDS[side][field])}</LoadLabel>
    );

  // Likewise for the red outlines a rejected submit leaves behind - they name draft fields, which
  // only stop 1 of each side has.
  const stopInvalidClass = (side: StopSide, index: number, field: keyof RouteStopDraft) =>
    index === 0
      ? invalidClass(PRIMARY_STOP_FIELDS[side][field])
      : field === 'city' && !stopsOfSide(draft, side)[index]?.city.trim()
        ? invalidClass(side === 'pickup' ? 'extraPickups' : 'extraDeliveries')
        : '';

  const addStop = (side: StopSide) =>
    setDraft((current) =>
      withStopsOfSide(current, side, [
        ...stopsOfSide(current, side),
        emptyRouteStop(current[PRIMARY_STOP_FIELDS[side].country] as string),
      ])
    );

  const removeStop = (side: StopSide, index: number) =>
    setDraft((current) =>
      withStopsOfSide(
        current,
        side,
        stopsOfSide(current, side).filter((_, position) => position !== index)
      )
    );

  const changeTransport = (transport: TransportType) => {
    if (lockedTransportType || transport === draft.transportType) return;
    setDraft((prev) => {
      const validCargoTypes = shipmentTypeOptions(transport);
      const validLoadingEquipment = loadingEquipmentOptions(transport);
      // Sea and rail share the leg-type vocabulary, so switching between
      // those two keeps the choice; only crossing in or out of the pair
      // resets it.
      const enteringSea = isContainerTransport(transport) && !isContainerTransport(prev.transportType);
      const leavingSea = !isContainerTransport(transport) && isContainerTransport(prev.transportType);
      const validCharacteristics = lenaFieldChoices(lang, 'characteristics', transport).map((choice) => choice.value);
      const validDocuments = lenaFieldChoices(lang, 'blType', transport).map((choice) => choice.value);
      const roadPlaces = ['Warehouse', 'Port', 'Airport'];
      const place = (key: 'pickupPlaceType' | 'deliveryPlaceType') => {
        if (enteringSea) return 'Port to Port';
        if (leavingSea) return INITIAL_DRAFT[key];
        if (transport === 'road' && !roadPlaces.includes(prev[key])) return INITIAL_DRAFT[key];
        if (transport === 'air' && !lenaFieldChoices(lang, key, transport).some((choice) => choice.value === prev[key]))
          return INITIAL_DRAFT[key];
        if (transport === 'warehouse' && key === 'deliveryPlaceType' && !['Warehouse', 'Area'].includes(prev[key])) return 'Area';
        return prev[key];
      };
      return {
        ...prev,
        transportType: transport,
        consignee: transport === 'warehouse' ? null : prev.consignee,
        cargoType: validCargoTypes.length === 0 || validCargoTypes.includes(prev.cargoType) ? prev.cargoType : validCargoTypes[0],
        loadingEquipment: prev.loadingEquipment.filter((item) => validLoadingEquipment.includes(item)),
        characteristics: prev.characteristics.filter((value) => validCharacteristics.includes(value)),
        blType: validDocuments.includes(prev.blType) ? prev.blType : '',
        pickupPlaceType: place('pickupPlaceType'),
        deliveryPlaceType: place('deliveryPlaceType'),
        tollRoadsIncluded: transport === 'road' && prev.tollRoadsIncluded,
        ferryIncluded: transport === 'road' && prev.ferryIncluded,
        cmrRequired: transport === 'road' && prev.cmrRequired,
        palletExchangeRequired: transport === 'road' && prev.palletExchangeRequired,
        // Only road collects and drops at more than one address; leaving it
        // would otherwise submit stops no other mode's form can show or edit.
        extraPickups: transport === 'road' ? prev.extraPickups : [],
        extraDeliveries: transport === 'road' ? prev.extraDeliveries : [],
      };
    });
  };

  const toggleSelection = (
    field: 'loadingEquipment' | 'bodyTypes' | 'warehouseEquipment' | 'specialRequirements' | 'characteristics',
    value: string
  ) => {
    setDraft((prev) => {
      const removing = prev[field].includes(value);
      const next = { ...prev, [field]: removing ? prev[field].filter((item) => item !== value) : [...prev[field], value] };
      if (field !== 'characteristics' || !removing) return next;
      if (value === 'DG / IMO') return { ...next, dgUnNumber: '', dgImoClass: '', dgPackingGroup: '', dgProperShippingName: '' };
      if (value === 'OOG') return { ...next, oogInGauge: '', oogLengthM: '', oogWidthM: '', oogHeightM: '', oogWeightKg: '' };
      return next;
    });
  };

  const addContainerSelection = () => {
    setDraft((prev) => ({
      ...prev,
      containerSelections: [...prev.containerSelections, { type: SEA_CONTAINER_TYPES[0].code, quantity: '1' }],
    }));
  };

  const updateContainerSelection = (index: number, patch: Partial<ContainerSelection>) => {
    setDraft((prev) => ({
      ...prev,
      containerSelections: prev.containerSelections.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    }));
  };

  const removeContainerSelection = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      containerSelections: prev.containerSelections.filter((_, i) => i !== index),
    }));
  };
  const startOver = async () => {
    const confirmed = await confirmAction({
      title: u('postLoadModal.restartTitle', ''),
      text: u('postLoadModal.restartText', ''),
      confirmText: u('postLoadModal.restartConfirm', ''),
    });
    if (!confirmed) return;
    if (draftId) {
      try {
        await api.loadDrafts.remove(draftId);
      } catch {
        // The draft may already be gone; starting over must not get stuck on this.
      }
    }
    setDraftId(null);
    setDraftSavedAt(null);
    resetDraftState();
  };

  const saveDraft = async () => {
    if (savingDraft) return;
    // A draft may be as empty as the user likes, but a malformed time or date would still be
    // rejected by the API with a message about a payload field nobody recognises.
    const issues = validateDraft(u, draft, 'draft');
    if (issues) {
      rejectSubmit(issues);
      return;
    }
    setSavingDraft(true);
    setSubmitError('');
    setRejected(null);
    try {
      const payload = buildDraftPayload(draft);
      if (draftId) {
        await api.loadDrafts.update(draftId, payload);
      } else {
        const response = await api.loadDrafts.create(payload);
        const newDraftId = response.data.id as string | number;
        setDraftId(newDraftId);
        // First manual save of a draft that was never opened from an existing LenaAI
        // conversation - give it one now so the user can keep chatting about it afterward.
        if (!sourceConversationId && currentUser) {
          try {
            const created = await api.conversations.create({
              company_id: companyId,
              created_by_user_id: currentUser.id,
              channel: 'inapp',
              subject: `${AI_DISPATCH_SUBJECT_PREFIX}${draft.loadTitle || u('postLoadModal.draftFallbackTitle', '')}`,
              canvas: true,
              load_draft_id: newDraftId,
              last_message_at: localTimestampForApi(),
              participant_ids: [currentUser.id],
            });
            onDraftConversationCreated?.(String(created.data.id));
          } catch {
            // Non-critical - the draft itself is already safely saved either way.
          }
        }
      }
      setDraftSavedAt(new Date());
      void showSuccess(u('postLoadModal.draftSavedTitle', ''), u('postLoadModal.draftSavedText', ''));
    } catch (error) {
      rejectFromApi(error, u('postLoadModal.draftSaveError', ''));
    } finally {
      setSavingDraft(false);
    }
  };

  const searchHsCatalog = async () => {
    const query = hsQuery.trim();
    if (query.length < 2 || hsSearching) return;
    const request = ++hsRequest.current;
    setHsSearching(true);
    try {
      const response = await api.hsCodes.search(query, 25, lang);
      if (hsRequest.current === request) setHsSuggestions(response.data);
    } catch (error) {
      if (hsRequest.current === request) setSubmitError(error instanceof Error ? error.message : u('HS catalog search failed', ''));
    } finally {
      if (hsRequest.current === request) setHsSearching(false);
    }
  };

  // Debounce mirrors the timing used for location suggestions elsewhere in the app
  // (useLocationAutocomplete).
  useEffect(() => {
    if (hsQuery.trim().length < 2) return undefined;
    const timer = window.setTimeout(() => void searchHsCatalog(), 350);
    return () => window.clearTimeout(timer);
  }, [hsQuery]);

  const toggleHsCode = (item: HsCodeMatch) => {
    setDraft((current) => ({
      ...current,
      hsCodes: current.hsCodes.some((existing) => existing.code === item.code)
        ? current.hsCodes.filter((existing) => existing.code !== item.code)
        : [...current.hsCodes, item],
    }));
    // Keep a list of matches available for another pick, but let typing start a new search.
    setHsQuery('', hsSuggestions.filter((match) => match.selectable !== false).length > 1);
  };

  const removeHsCode = (code: string) => {
    setDraft((current) => ({ ...current, hsCodes: current.hsCodes.filter((item) => item.code !== code) }));
  };

  // Shared by the plain "Objavi" button and the "Objavi + Last Mile Delivery" flow below - the
  // latter needs to know whether the publish actually succeeded before it goes on to create a
  // second draft/conversation, without showing its own duplicate confirm prompt.
  const publishLoad = async (tracking = false): Promise<boolean> => {
    const issues = validateDraft(u, draft);
    if (issues) {
      rejectSubmit(issues);
      return false;
    }
    setIsSubmitting(true);
    setSubmitError('');
    setRejected(null);
    try {
      // Keep chapterCode/chapterName (and heading) alongside code/description/confidence so the
      // category icon shown on a pill stays correct after the load is saved and reloaded for
      // editing, instead of falling back to the generic icon once that context is stripped.
      const payload = { ...buildLoadPayload(draft), ...crmLink };
      const response = editLoadId
        ? await api.loads.update(editLoadId, payload)
        : await api.loads.create({
            ...payload,
            company_id: companyId ?? null,
            status: tracking ? 'pending' : 'posted',
            published_at: tracking ? null : new Date().toISOString(),
            ...(tracking ? { vehicle_id: Number(publishVehicleId), must_be_trackable: true } : {}),
          });
      // Publishing a load built through the LenaAI canvas finally links the conversation that
      // built it to the real load record, and turns canvas mode off — the next message in that
      // conversation then automatically gets full load-scoped Q&A (DispatchChatController branches
      // its whole prompt on conversation.freightLoad), so the user can keep asking about the route.
      if (!editLoadId && sourceConversationId) {
        try {
          await api.conversations.update(sourceConversationId, { load_id: response.data.id, canvas: false });
        } catch {
          // The load is already published; a failed link-back must not surface as a publish error.
        }
      }
      publishedLoadId.current = typeof response.data.id === 'string' || typeof response.data.id === 'number' ? response.data.id : null;
      onSaved?.(response.data);
      onClose();
      void showSuccess(
        editLoadId ? u('postLoadModal.updatedTitle', '') : u('postLoadModal.publishedTitle', ''),
        editLoadId ? u('postLoadModal.updatedText', '') : u('postLoadModal.publishedText', '')
      );
      return true;
    } catch (error) {
      rejectFromApi(error, u('postLoadModal.apiError', ''));
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const publishWarehouseLoad = async (): Promise<boolean> => {
    const issues = validateDraft(u, draft);
    if (issues) {
      rejectSubmit(issues);
      return false;
    }
    setIsSubmitting(true);
    setSubmitError('');
    setRejected(null);
    try {
      const payload = { ...buildWarehouseLoadPayload(draft), ...crmLink };
      const response = await api.loads.create({ ...payload, company_id: companyId ?? null });
      onSaved?.(response.data);
      onClose();
      void showSuccess(u('postLoadModal.warehousePublishedTitle', ''), u('postLoadModal.warehousePublishedText', ''));
      return true;
    } catch (error) {
      rejectFromApi(error, u('postLoadModal.apiError', ''));
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const publishOwnWarehouseReceipt = async (): Promise<boolean> => {
    const issues = validateDraft(u, draft);
    if (issues) {
      rejectSubmit(issues);
      return false;
    }
    if (!draft.warehouseId) return false;
    setIsSubmitting(true);
    setSubmitError('');
    setRejected(null);
    try {
      // This is an internal receipt record, not a marketplace listing. Publishing it creates the
      // scheduled inbound movement that appears under My docks.
      const response = receiptLoad.current
        ? { data: receiptLoad.current }
        : await api.loads.create({
            ...(draft.transportType === 'warehouse' ? buildWarehouseLoadPayload(draft) : buildLoadPayload(draft)),
            ...crmLink,
            company_id: companyId ?? null,
            status: 'pending',
            published_at: null,
          });
      receiptLoad.current = response.data;
      await api.warehouseMovements.create({
        company_id: companyId,
        warehouse_id: Number(draft.warehouseId),
        load_id: Number(response.data.id),
        direction: 'inbound',
        status: 'scheduled',
        scheduled_at:
          toApiDateTime(draft.deliveryDate || draft.warehouseStartDate, draft.deliveryTimeFrom) || new Date().toISOString(),
        customer_name: currentUser?.name || null,
        storage_type: draft.warehouseStorageType || null,
        pallets: draft.pallets ? Number(draft.pallets) : null,
        cbm: draft.volumeM3 ? Number(draft.volumeM3) : null,
        weight_kg: draft.weightKg ? toApiWeightKg(draft.weightKg, draft.weightUnit) : null,
        rate: draft.budget ? Number(draft.budget) : null,
        currency: draft.freightCurrency,
        description: draft.loadTitle || null,
      });
      receiptLoad.current = null;
      if (sourceConversationId) {
        try {
          await api.conversations.update(sourceConversationId, { load_id: response.data.id, canvas: false });
        } catch {
          // The receipt and dock movement already exist; linking chat history is secondary.
        }
      }
      onSaved?.(response.data);
      onClose();
      void showSuccess(u('postLoadModal.receiptScheduledTitle', ''), u('postLoadModal.receiptScheduledText', ''));
      return true;
    } catch (error) {
      rejectFromApi(error, u('postLoadModal.apiError', ''));
      if (receiptLoad.current) setSubmitError(publishText(lang).receiptRetry);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const openPublication = (lastMile = false) => {
    if (isSubmitting) return;
    // The receiving facility belongs to the next step; all cargo, route and contact
    // validation stays in the form and must pass before the sidebar can open.
    const issues = validateDraft(u, { ...draft, storageTarget: 'exchange' });
    if (issues) {
      setPublishOpen(false);
      rejectSubmit(issues);
      return;
    }
    setPublishLastMile(lastMile);
    setSubmitError('');
    setRejected(null);
    if (!receiptLoad.current) {
      if (draft.storageTarget === 'own') setPublishDestination('warehouse');
      else if (draft.transportType === 'warehouse' && publishDestination === 'tracking') selectPublishDestination('exchange');
    }
    setPublishOpen(true);
  };

  const submit = async () => {
    if (opsCompanyId) {
      if (isSubmitting) return;
      if (!draft.loadTitle.trim()) {
        setStep('cargo');
        setSubmitError(
          lang === 'de'
            ? 'Titel eingeben.'
            : ['bs', 'hr', 'sr'].includes(lang)
              ? 'Unesi naziv naloga / upita.'
              : 'Enter an order / inquiry title.'
        );
        return;
      }
      if (opsKind === 'order') {
        const issues = validateDraft(u, draft);
        if (issues) {
          rejectSubmit(issues);
          return;
        }
      }
      setIsSubmitting(true);
      setSubmitError('');
      try {
        const payload = buildLoadPayload(draft);
        const response = await api.accounting.send<Record<string, unknown>>(opsCompanyId, 'ops/orders', {
          title: draft.loadTitle,
          kind: opsKind,
          source: 'manual',
          department: draft.transportType === 'warehouse' ? 'warehouse' : draft.transportType,
          customer_name: draft.consignee?.name || undefined,
          intake_currency: draft.freightCurrency || 'EUR',
          external_reference: draft.bookingReference || null,
          planned_start_at: draft.pickupDate || null,
          planned_end_at: draft.deliveryDate || null,
          operations: ['booking', 'goods_documents', 'pickup', 'transport', 'delivery'],
          cargo: {
            goods_type: payload.goods_type,
            weight_kg: payload.weight_kg,
            volume_m3: payload.volume_m3,
            pallets: payload.pallets,
          },
          route: { from: draft.pickupCity || null, to: draft.deliveryCity || null },
          form_data: payload,
        });
        onSaved?.(response.data);
        onClose();
      } catch (error) {
        rejectFromApi(error, u('postLoadModal.apiError', ''));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }
    if (!editLoadId) {
      openPublication();
      return;
    }
    if (isSubmitting) return;
    const confirmed = await confirmAction({
      title: u('postLoadModal.saveChangesTitle', ''),
      text: u('postLoadModal.saveChangesText', ''),
      confirmText: u('common.save', ''),
    });
    if (confirmed) await publishLoad();
  };

  const confirmPublication = async () => {
    if (publicationLock.current || isSubmitting) return;
    if (publishDestination === 'warehouse' && !ownedWarehouses.some((w) => String(w.id) === draft.warehouseId)) return;
    if (
      publishDestination === 'tracking' &&
      (draft.transportType === 'warehouse' || !publishVehicles.some((v) => String(v.id) === publishVehicleId))
    )
      return;
    const issues = validateDraft(u, draft);
    if (issues) {
      setPublishOpen(false);
      rejectSubmit(issues);
      return;
    }
    publicationLock.current = true;
    try {
      if (publishDestination === 'warehouse') {
        await publishOwnWarehouseReceipt();
        return;
      }
      if (publishDestination === 'tracking') {
        await publishLoad(true);
        return;
      }
      if (publishLastMile) {
        await submitWithLastMile();
        return;
      }
      if (draft.transportType === 'warehouse') {
        const published = await publishWarehouseLoad();
        if (published) await startWarehouseTransportDraft();
        return;
      }
      await publishLoad();
    } finally {
      publicationLock.current = false;
    }
  };

  // Publishing a storage request only covers the storing - the goods still have to reach that
  // warehouse. Same machinery as the last-mile flow below: a pre-filled road draft plus a LenaAI
  // conversation to finish it, so the warehouse end of the trip is never re-typed. Where the goods
  // are collected from is the one thing the storage request never asked, so the chat asks for it.
  const startWarehouseTransportDraft = async () => {
    if (!currentUser) return;
    try {
      const transportDraft: LoadDraft = {
        ...INITIAL_DRAFT,
        transportType: 'road',
        loadTitle: `${draft.loadTitle || u('postLoadModal.draftFallbackTitle', '')} - ${u('postLoadModal.warehouseTransportSuffix', '')}`,
        // Road only offers Warehouse/Terminal as delivery place types, and an area request has no
        // one address to deliver to - the picked area's label and centre are what the AI works from.
        deliveryPlaceType: 'Warehouse',
        deliveryAddress: draft.deliveryAddress,
        deliveryCity: draft.deliveryCity,
        deliveryPostalCode: draft.deliveryPostalCode,
        deliveryCountry: draft.deliveryCountry,
        deliveryLatitude: draft.deliveryLatitude,
        deliveryLongitude: draft.deliveryLongitude,
        deliveryDate: draft.deliveryDate,
        deliveryDateTo: draft.deliveryDateTo,
        deliveryTimeFrom: draft.deliveryTimeFrom,
        deliveryTimeTo: draft.deliveryTimeTo,
        // The cargo was just described on the storage request, so it carries over rather than
        // being asked for a second time in the chat.
        ...roadCargo(draft),
        cargoType: 'FTL',
      };
      const draftResponse = await api.loadDrafts.create(buildDraftPayload(transportDraft));
      const newDraftId = draftResponse.data.id as string | number;

      const conversationResponse = await api.conversations.create({
        company_id: companyId,
        created_by_user_id: currentUser.id,
        channel: 'inapp',
        subject: `${AI_DISPATCH_SUBJECT_PREFIX}${u('postLoadModal.warehouseTransportSuffix', '')} - ${draft.loadTitle || u('postLoadModal.draftFallbackTitle', '')}`,
        canvas: true,
        load_draft_id: newDraftId,
        last_message_at: localTimestampForApi(),
        participant_ids: [currentUser.id],
        greeting: 'warehouse_transport',
        lang,
      });
      const newConversationId = String(conversationResponse.data.id);

      try {
        await api.messages.create({
          conversation_id: newConversationId,
          sender_user_id: currentUser.id,
          body: '[[LENA_ACTION:continue_add_yes]]',
          sent_at: new Date().toISOString(),
        });
        await api.dispatchChat.reply(Number(newConversationId), lang);
      } catch {
        // The draft and conversation already exist either way - the user can still tap "Yes"
        // themselves if the auto-advance turn failed.
      }

      onDraftConversationCreated?.(newConversationId);
    } catch {
      // The storage request itself is already published; a failed follow-up draft must not be
      // reported as if the whole publish had failed.
    }
  };

  // Air/Sea loads whose delivery is a straight door address can also spin up a pre-filled road
  // draft for the airport/port-to-door leg in the same click, instead of the user having to
  // publish, then separately start a whole new Post Load flow and re-type the same address.
  const isLastMileEligible =
    (draft.transportType === 'air' && draft.deliveryPlaceType === 'Address + Last Mile Delivery') ||
    (isContainerTransport(draft.transportType) && draft.deliveryPlaceType === 'Port to Door');

  const submitWithLastMile = async () => {
    if (isSubmitting) return;

    const published = await publishLoad();
    if (!published || !currentUser) return;

    try {
      const lastMileDraft = linkedLastMileDraft(
        draft,
        `${draft.loadTitle || u('postLoadModal.draftFallbackTitle', '')} - Last Mile Delivery`,
        publishedLoadId.current ?? undefined
      );
      const draftResponse = await api.loadDrafts.create(buildDraftPayload(lastMileDraft));
      const newDraftId = draftResponse.data.id as string | number;

      const conversationResponse = await api.conversations.create({
        company_id: companyId,
        created_by_user_id: currentUser.id,
        channel: 'inapp',
        subject: `${AI_DISPATCH_SUBJECT_PREFIX}${u('postLoadModal.lastMileSubjectPrefix', '')} - ${draft.loadTitle || u('postLoadModal.draftFallbackTitle', '')}`,
        canvas: true,
        load_draft_id: newDraftId,
        last_message_at: localTimestampForApi(),
        participant_ids: [currentUser.id],
        greeting: 'last_mile',
        lang,
      });
      const newConversationId = String(conversationResponse.data.id);

      // Auto-advance the guide past the "continue?" prompt so the user lands directly on the
      // first real missing-field question instead of having to click "Yes" themselves - mirrors
      // what useLenaAiChat's sendQuickAction('continue_add_yes') does under the hood.
      try {
        await api.messages.create({
          conversation_id: newConversationId,
          sender_user_id: currentUser.id,
          body: '[[LENA_ACTION:continue_add_yes]]',
          sent_at: new Date().toISOString(),
        });
        await api.dispatchChat.reply(Number(newConversationId), lang);
      } catch {
        // The draft and conversation already exist either way - the user can still tap "Yes"
        // themselves if the auto-advance turn failed.
      }

      onDraftConversationCreated?.(newConversationId);
    } catch {
      // The load itself already published successfully; a failed last-mile draft/conversation
      // must not be reported as if the whole action failed.
    }
  };

  return {
    lang,
    u,
    opsKind,
    setOpsKind,
    opsLabel,
    opsCompanyId,
    editLoadId,
    lockedTransportType,
    crmCompanyId,
    crmDocumentId,
    crmQuoteVersionId,
    currentUser,
    companyId,
    onOpenLenaAI,
    onClose,
    step,
    setStep,
    stepIndex,
    contentScrollRef,
    stepCompletion,
    draft,
    setDraft,
    draftId,
    savingDraft,
    draftSavedAt,
    saveDraft,
    startOver,
    submit,
    isLoadingExisting,
    isSubmitting,
    submitError,
    invalidFields,
    invalidClass,
    fieldLabel,
    titleLabel,
    fieldExample,
    fieldChoices,
    fieldOptions,
    fieldTitle,
    optionIcon,
    aiFieldCount,
    aiFieldCountByStep,
    transportOptions,
    activeTransportOption,
    changeTransport,
    equipmentCovers,
    toggleSelection,
    addContainerSelection,
    updateContainerSelection,
    removeContainerSelection,
    setField,
    packagingOpen,
    setPackagingOpen,
    hsSearchRef,
    hsQuery,
    setHsQuery,
    hsSuggestions,
    searchHsCatalog,
    hsSearching,
    toggleHsCode,
    removeHsCode,
    routeStops,
    pickupStops,
    deliveryStops,
    routeStopName,
    routeMapStops,
    routeDistanceKm,
    measuringRoute,
    drivenRoute,
    placeTypeChoices,
    addStop,
    removeStop,
    stopFieldLabel,
    stopInvalidClass,
    setAddressMap,
    addressMap,
    addressMapStop,
    areaMapOpen,
    setAreaMapOpen,
    routeMapOpen,
    setRouteMapOpen,
    dropzoneOpen,
    setDropzoneOpen,
    applyScan,
    scannedDocuments,
    viewingDocument,
    viewingDocId,
    setViewingDocId,
    isLastMileEligible,
    openPublication,
    publishOpen,
    setPublishOpen,
    publishDestination,
    selectPublishDestination,
    confirmPublication,
    publishVehicles,
    setPublishVehicles,
    publishVehicleId,
    setPublishVehicleId,
    publishResourcesLoading,
    publishResourcesError,
    setPublishResourcesVersion,
    receiptLoad,
    ownedWarehouses,
    setOwnedWarehouses,
    selectOwnedWarehouse,
    addWarehouseOpen,
    setAddWarehouseOpen,
    addVehicleOpen,
    setAddVehicleOpen,
  };
};

export type PostLoadForm = ReturnType<typeof usePostLoad>;
