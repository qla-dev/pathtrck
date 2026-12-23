import { formSubtitle } from '../../../lib/formSubtitles';
import type { Dispatch, SetStateAction } from 'react';
import { ArrowDownToLine, CalendarDays, Landmark, MapPin, Radar, Warehouse } from 'lucide-react';
import type { Language } from '../../../types';
import { CountrySelect } from '../../location/CountrySelect';
import { Label, SectionCard, SelectField, TextField } from '../AddWarehouseModal/fields';
import { AddressAutocompleteField } from './AddressAutocompleteField';
import { WarehouseAutocompleteField } from './WarehouseAutocompleteField';
import { DateInput } from './DateInput';
import { TimeInput } from './TimeInput';
import { VerticalRoutePoint } from './VerticalRoutePoint';
import type { LoadDraft } from './types';

type SetField = <K extends keyof LoadDraft>(key: K, value: LoadDraft[K]) => void;
type Setter = Dispatch<SetStateAction<LoadDraft>>;
// Supplied by PostLoadModal: outlines a field in red once a submit was rejected because of it.
type InvalidClass = (...fields: Array<keyof LoadDraft>) => string;

/** One of the warehouses this account owns, offered as the receiving facility for an own-stock receipt. */
export type OwnedWarehouse = {
  id: number;
  name: string;
  city: string;
  countryCode: string;
  address: string;
  latitude: string;
  longitude: string;
};

export const WarehouseLocationFields = ({
  draft,
  setField,
  setDraft,
  u,
  lang,
  onOpenWarehouseArea,
  invalidClass,
}: {
  draft: LoadDraft;
  setField: SetField;
  setDraft: Setter;
  u: (key: string, fallback: string) => string;
  lang: Language;
  onOpenWarehouseArea: () => void;
  invalidClass: InvalidClass;
}) => {
  // Warehouse requests posted before the area picker existed carry the old 'Address' place type -
  // they are area requests in all but name, so anything that is not one concrete warehouse counts
  // as one rather than leaving neither option selected.
  const isAreaRequest = draft.deliveryPlaceType !== 'Warehouse';
  const radiusKm = Number(draft.deliveryRadiusKm) || 25;
  const warehouseTarget = draft.deliveryCity || draft.deliveryAddress;
  const warehouseTargetValue = warehouseTarget ? (isAreaRequest ? warehouseTarget + ' · ' + radiusKm + ' km' : warehouseTarget) : '—';
  const storageTargetValue =
    draft.storageTarget === 'own'
      ? draft.warehouseName || u('postLoadModal.storageTargetOwn', '')
      : u('postLoadModal.storageTargetExchange', '');
  const storagePeriodValue = !draft.deliveryDate
    ? '—'
    : draft.warehouseIsOngoing
      ? draft.deliveryDate + ' · ' + u('postLoadModal.warehouseOngoing', '')
      : draft.deliveryDate + (draft.deliveryDateTo ? ' - ' + draft.deliveryDateTo : '');

  return (
    <div className="grid items-start gap-3 lg:grid-cols-3">
      <SectionCard
        icon={Warehouse}
        title={u('postLoadModal.warehousePreferredLocation', '')}
        subtitle={formSubtitle(lang, 'storagePlace')}
      >
        <div className="space-y-3">
          <div>
            <Label>{u('postLoadModal.deliveryPlaceType', '')}</Label>
            <SelectField
              icon={MapPin}
              aria-label={u('postLoadModal.deliveryPlaceType', '')}
              value={isAreaRequest ? 'Area' : 'Warehouse'}
              onChange={(event) => setField('deliveryPlaceType', event.target.value)}
            >
              <option value="Warehouse">{u('postLoadModal.warehouse', '')}</option>
              <option value="Area">{u('postLoadModal.warehouseArea', '')}</option>
            </SelectField>
          </div>
          <div className={invalidClass('deliveryAddress')}>
            <Label>{isAreaRequest ? u('postLoadModal.warehousePreferredArea', '') : u('postLoadModal.selectWarehouse', '')}</Label>
            {!isAreaRequest ? (
              <WarehouseAutocompleteField
                value={draft.deliveryAddress}
                onChange={(value) => setField('deliveryAddress', value)}
                onSelectWarehouse={(warehouse) =>
                  setDraft((current) => ({
                    ...current,
                    deliveryAddress: [warehouse.name, warehouse.address].filter(Boolean).join(' — '),
                    deliveryCity: warehouse.city,
                    deliveryCountry: warehouse.countryCode || current.deliveryCountry,
                    deliveryLatitude: warehouse.latitude,
                    deliveryLongitude: warehouse.longitude,
                  }))
                }
                placeholder={u('postLoadModal.warehouseSearchPlaceholder', '')}
                loadingLabel={u('postLoadModal.loadingWarehouses', '')}
                emptyLabel={u('postLoadModal.noWarehousesFound', '')}
              />
            ) : (
              <div className="space-y-2">
                <AddressAutocompleteField
                  compact
                  value={draft.deliveryAddress}
                  onChange={(value) => setField('deliveryAddress', value)}
                  onSelectLocation={(location) =>
                    setDraft((current) => ({
                      ...current,
                      deliveryAddress: location.label,
                      deliveryCity: location.city || current.deliveryCity,
                      deliveryCountry: location.countryCode || current.deliveryCountry,
                      deliveryLatitude: String(location.latitude),
                      deliveryLongitude: String(location.longitude),
                    }))
                  }
                  placeholder={u('postLoadModal.warehouseAreaPlaceholder', '')}
                  onOpenMap={onOpenWarehouseArea}
                  mapButtonLabel={u('map.chooseArea', '')}
                  mapButtonIcon={Radar}
                  accentClassName="text-primary"
                />
                <div className={invalidClass('deliveryRadiusKm')}>
                  <Label>{u('postLoadModal.areaRadius', '')} (km)</Label>
                  <TextField
                    icon={Radar}
                    type="number"
                    min={5}
                    max={300}
                    step={5}
                    value={draft.deliveryRadiusKm}
                    onChange={(event) => setField('deliveryRadiusKm', event.target.value)}
                    onBlur={() => setField('deliveryRadiusKm', String(Math.max(5, Math.min(300, radiusKm))))}
                  />
                  <p className="mt-1 text-[11px] text-slate-500">{u('postLoadModal.areaRadiusHint', '')}</p>
                </div>
              </div>
            )}
          </div>
          <div className="grid gap-3">
            <div className={invalidClass('deliveryCountry')}>
              <Label>{u('postLoadModal.country', '')}</Label>
              <CountrySelect value={draft.deliveryCountry} onChange={(value) => setField('deliveryCountry', value)} />
            </div>
            <div className={invalidClass('deliveryCity')}>
              <Label required>{u('postLoadModal.deliveryCity', '')}</Label>
              <TextField
                aria-invalid={!!invalidClass('deliveryCity')}
                value={draft.deliveryCity}
                onChange={(event) => setField('deliveryCity', event.target.value)}
                placeholder={u('postLoadModal.cityCountry', '')}
              />
            </div>
          </div>
        </div>
      </SectionCard>
      <SectionCard
        icon={CalendarDays}
        title={u('postLoadModal.storagePeriod', '')}
        subtitle={formSubtitle(lang, 'storageDates')}
      >
        <div className="grid grid-cols-2 items-end gap-3">
          <div className={invalidClass('deliveryDate')}>
            <Label required>{u('postLoadModal.warehouseStartDate', '')}</Label>
            <DateInput
              value={draft.deliveryDate}
              onChange={(value) => setDraft((current) => ({ ...current, deliveryDate: value, warehouseStartDate: value }))}
              placeholder="dd.mm.yyyy"
              lang={lang}
            />
          </div>
          <div className={invalidClass('deliveryDateTo')}>
            <Label>{u('postLoadModal.warehouseEndDate', '')}</Label>
            <DateInput
              value={draft.deliveryDateTo}
              onChange={(value) => setDraft((current) => ({ ...current, deliveryDateTo: value, warehouseEndDate: value }))}
              placeholder="dd.mm.yyyy"
              lang={lang}
            />
          </div>
          <div className={invalidClass('deliveryTimeFrom')}>
            <Label>{u('postLoadModal.deliveryTimeFrom', '')}</Label>
            <TimeInput value={draft.deliveryTimeFrom} onChange={(value) => setField('deliveryTimeFrom', value)} placeholder="hh:mm" />
          </div>
          <div className={invalidClass('deliveryTimeTo')}>
            <Label>{u('postLoadModal.deliveryTimeTo', '')}</Label>
            <TimeInput value={draft.deliveryTimeTo} onChange={(value) => setField('deliveryTimeTo', value)} placeholder="hh:mm" />
          </div>
        </div>
      </SectionCard>
      <SectionCard
        icon={Warehouse}
        title={u('postLoadModal.storageSummaryTitle', '')}
        subtitle={formSubtitle(lang, 'storageReview')}
      >
        <div className="flex min-w-0 flex-1 flex-col">
          <VerticalRoutePoint
            icon={draft.storageTarget === 'own' ? ArrowDownToLine : Landmark}
            iconClassName="bg-emerald-500 shadow-emerald-500/20"
            label={u('postLoadModal.storageTarget', '')}
            value={storageTargetValue}
          />
          <VerticalRoutePoint
            icon={isAreaRequest ? Radar : Warehouse}
            iconClassName="bg-blue-500 shadow-blue-500/20"
            label={isAreaRequest ? u('postLoadModal.warehousePreferredArea', '') : u('postLoadModal.warehousePreferredLocation', '')}
            value={warehouseTargetValue}
            last
          />
        </div>
        <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs font-semibold text-slate-500">
          <span>{u('postLoadModal.storagePeriod', '')}</span>
          <span className="text-primary">{storagePeriodValue}</span>
        </div>
      </SectionCard>
    </div>
  );
};
