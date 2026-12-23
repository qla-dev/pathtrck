import { CheckCircle2, Landmark, Loader2, Plus, Radar, Send, Truck, Warehouse } from 'lucide-react';
import type { Language } from '../../../types';
import { ui } from '../../../i18n';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { IconSelect } from '../../ui/IconSelect';
import { Notice } from '../../ui/Notice';
import { Label } from '../AddWarehouseModal/fields';
import type { OwnedWarehouse } from './WarehouseFormFields';

export type PublishDestination = 'exchange' | 'warehouse' | 'tracking';
export type PublishVehicle = { id: number; name: string };

const bs = {
  title: 'Odredište objave',
  hint: 'Odaberite gdje želite poslati ovaj teret.',
  exchange: 'Berza tereta',
  storageExchange: 'Berza skladištenja',
  available: 'Uvijek dostupno',
  warehouse: 'Privatno skladište',
  receipt: 'Zaprimi robu i kreiraj prijem u skladište.',
  tracking: 'Praćenje',
  trackingHint: 'Dodaj teret u praćenje i dodijeli vozilo.',
  noWarehouse: 'Prvo dodajte svoje skladište.',
  noFleet: 'Prvo dodajte vozilo u flotu.',
  createWarehouse: 'Kreiraj skladište',
  createVehicle: 'Dodaj vozilo',
  chooseWarehouse: 'Odaberite skladište',
  chooseVehicle: 'Odaberite vozilo',
  confirm: 'Potvrdi',
  close: 'Zatvori',
  loading: 'Učitavanje…',
  storageTracking: 'Za skladištenje odaberite berzu skladištenja ili prijem robe.',
  loadError: 'Nije moguće učitati skladišta ili flotu.',
  retry: 'Pokušaj ponovo',
  receiptRetry: 'Teret je kreiran, ali prijem nije dovršen. Potvrdite ponovo da dovršite prijem.',
};
const en: typeof bs = {
  title: 'Publication destination',
  hint: 'Choose where to send this load.',
  exchange: 'Freight exchange',
  storageExchange: 'Storage exchange',
  available: 'Always available',
  warehouse: 'Private warehouse',
  receipt: 'Receive goods and create a warehouse receipt.',
  tracking: 'Tracking',
  trackingHint: 'Add the load to tracking and assign a vehicle.',
  noWarehouse: 'Add your warehouse first.',
  noFleet: 'Add a vehicle to your fleet first.',
  createWarehouse: 'Create warehouse',
  createVehicle: 'Add vehicle',
  chooseWarehouse: 'Select warehouse',
  chooseVehicle: 'Select vehicle',
  confirm: 'Confirm',
  close: 'Close',
  loading: 'Loading…',
  storageTracking: 'For storage, choose the storage exchange or goods receipt.',
  loadError: 'Could not load warehouses or fleet.',
  retry: 'Try again',
  receiptRetry: 'The load was created, but its receipt is incomplete. Confirm again to finish the receipt.',
};
const de: typeof bs = {
  title: 'Veröffentlichungsziel',
  hint: 'Wählen Sie, wohin diese Ladung gesendet wird.',
  exchange: 'Frachtenbörse',
  storageExchange: 'Lagerbörse',
  available: 'Immer verfügbar',
  warehouse: 'Eigenes Lager',
  receipt: 'Waren annehmen und einen Lagereingang erstellen.',
  tracking: 'Sendungsverfolgung',
  trackingHint: 'Ladung zur Verfolgung hinzufügen und ein Fahrzeug zuweisen.',
  noWarehouse: 'Fügen Sie zuerst Ihr Lager hinzu.',
  noFleet: 'Fügen Sie zuerst ein Fahrzeug zum Fuhrpark hinzu.',
  createWarehouse: 'Lager erstellen',
  createVehicle: 'Fahrzeug hinzufügen',
  chooseWarehouse: 'Lager auswählen',
  chooseVehicle: 'Fahrzeug auswählen',
  confirm: 'Bestätigen',
  close: 'Schließen',
  loading: 'Wird geladen…',
  storageTracking: 'Wählen Sie für die Lagerung die Lagerbörse oder den Wareneingang.',
  loadError: 'Lager oder Fuhrpark konnten nicht geladen werden.',
  retry: 'Erneut versuchen',
  receiptRetry: 'Die Ladung wurde erstellt, der Wareneingang ist unvollständig. Bestätigen Sie erneut, um ihn abzuschließen.',
};
export const publishText = (lang: Language): typeof bs =>
  ({
    en,
    de,
    bs,
    hr: { ...bs, exchange: 'Burza tereta', storageExchange: 'Burza skladištenja', retry: 'Pokušaj ponovno' },
    sr: {
      ...bs,
      title: 'Odredište objave',
      hint: 'Izaberite gde želite poslati ovaj teret.',
      receipt: 'Primi robu i kreiraj prijem u skladište.',
      chooseWarehouse: 'Izaberite skladište',
      chooseVehicle: 'Izaberite vozilo',
    },
  })[lang || 'en'] ?? en;

type Props = {
  open: boolean;
  lang: Language;
  storage: boolean;
  transportLabel: string;
  destination: PublishDestination;
  onDestination: (value: PublishDestination) => void;
  warehouses: OwnedWarehouse[];
  warehouseId: string;
  onWarehouse: (warehouse: OwnedWarehouse) => void;
  vehicles: PublishVehicle[];
  vehicleId: string;
  onVehicle: (id: string) => void;
  loading: boolean;
  resourceError: boolean;
  onRetry: () => void;
  onCreateWarehouse: () => void;
  onCreateVehicle?: () => void;
  busy: boolean;
  locked?: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
};

export const PublishPropery = (props: Props) => {
  if (!props.open) return null;
  const text = publishText(props.lang);
  const ready =
    props.destination === 'exchange' ||
    (!props.loading &&
      !props.resourceError &&
      (props.destination === 'warehouse'
        ? props.warehouses.some((w) => String(w.id) === props.warehouseId)
        : !props.storage && props.vehicles.some((v) => String(v.id) === props.vehicleId)));
  const locked = props.busy || props.locked;
  const warehouse = props.destination === 'warehouse';
  const tracking = props.destination === 'tracking';
  const resources = warehouse ? props.warehouses : props.vehicles;
  const label = warehouse ? text.chooseWarehouse : text.chooseVehicle;
  const create = warehouse ? props.onCreateWarehouse : props.onCreateVehicle;
  const destinations = [
    { value: 'exchange', label: props.storage ? text.storageExchange : text.exchange, icon: Landmark },
    { value: 'warehouse', label: text.warehouse, icon: Warehouse },
    ...(!props.storage ? [{ value: 'tracking', label: text.tracking, icon: Radar }] : []),
  ] as const;
  return (
    <Dialog
      title={text.title}
      subtitle={props.transportLabel}
      icon={Send}
      closeDisabled={props.busy}
      closeLabel={text.close}
      onClose={props.onClose}
      closeOnBackdrop
      fullscreen={false}
      size="sm"
      footer={
        <>
          <Button variant="ghost" disabled={props.busy} onClick={props.onClose}>
            {text.close}
          </Button>
          <Button className="gap-2" disabled={props.busy || !ready} onClick={props.onConfirm}>
            {props.busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            {text.confirm}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <Label>{text.hint}</Label>
          <IconSelect
            icon={Send}
            placeholder={text.title}
            ariaLabel={text.title}
            value={props.destination}
            disabled={locked}
            options={[...destinations]}
            onChange={(value) => props.onDestination(value as PublishDestination)}
          />
          <p className="mt-1 text-xs text-slate-500">{warehouse ? text.receipt : tracking ? text.trackingHint : text.available}</p>
        </div>
        {(warehouse || tracking) &&
          (props.loading ? (
            <p role="status" className="text-xs text-slate-500">
              {text.loading}
            </p>
          ) : props.resourceError ? (
            <>
              <Notice tone="bad">{text.loadError}</Notice>{' '}
              <button type="button" onClick={props.onRetry} className="underline">
                {text.retry}
              </button>
            </>
          ) : resources.length ? (
            <div>
              <Label required>{label}</Label>
              <IconSelect
                icon={warehouse ? Warehouse : Truck}
                placeholder={label}
                disabled={locked}
                searchable
                searchPlaceholder={ui(props.lang, 'common.search', 'Search')}
                value={warehouse ? props.warehouseId : props.vehicleId}
                options={resources.map((item) => ({ value: String(item.id), label: item.name, icon: warehouse ? Warehouse : Truck }))}
                onChange={(id) => {
                  if (!warehouse) return props.onVehicle(id);
                  const selected = props.warehouses.find((item) => String(item.id) === id);
                  if (selected) props.onWarehouse(selected);
                }}
              />
            </div>
          ) : (
            <div className="space-y-2">
              <Notice>{warehouse ? text.noWarehouse : text.noFleet}</Notice>
              {create && (
                <Button variant="outline" size="sm" className="gap-1" disabled={locked} onClick={create}>
                  <Plus className="h-4 w-4" />
                  {warehouse ? text.createWarehouse : text.createVehicle}
                </Button>
              )}
            </div>
          ))}
        {props.error && <Notice tone="bad">{props.error}</Notice>}
      </div>
    </Dialog>
  );
};
