import { formSubtitle } from '../../../lib/formSubtitles';
import { Clock3, Map as MapGlyphIcon, MapPin, PlaneLanding, Plus, Ship, Truck, Warehouse } from 'lucide-react';
import { CountrySelect } from '../../location/CountrySelect';
import { IconSelect } from '../../ui/IconSelect';
import { Button } from '../../ui/Button';
import { Label, SectionCard, TextField } from '../AddWarehouseModal/fields';
import { AddressAutocompleteField } from './AddressAutocompleteField';
import { AirportAutocompleteField } from './AirportAutocompleteField';
import { DateInput } from './DateInput';
import { PortAutocompleteField } from './PortAutocompleteField';
import { TimeInput } from './TimeInput';
import { withStopPatch, type StopSide } from './routeStops';
import { isContainerTransport, type RouteStopDraft } from './types';
import { formatTimeRangeMask } from './timeMask';
import type { PostLoadForm } from './usePostLoad';

type Props = { form: PostLoadForm; side: StopSide };

function StopFields({ form, side, index, total, value }: Props & { index: number; total: number; value: RouteStopDraft }) {
  const { u, lang, draft, placeTypeChoices, setDraft, setField, setAddressMap, stopFieldLabel, stopInvalidClass } = form;
  const pickup = side === 'pickup';
  const road = draft.transportType === 'road';
  const rail = draft.transportType === 'rail';
  const container = isContainerTransport(draft.transportType);
  const air = draft.transportType === 'air';
  const heading = container
    ? u(pickup ? 'postLoadModal.originBlock' : 'postLoadModal.destinationBlock', '')
    : u(pickup ? 'postLoadModal.pickupBlock' : 'postLoadModal.deliveryBlock', '');
  const typeLabel = container
    ? u(pickup ? 'postLoadModal.seaOriginType' : 'postLoadModal.seaDestinationType', '')
    : u(pickup ? 'postLoadModal.pickupPlaceType' : 'postLoadModal.deliveryPlaceType', '');
  const options = road
    ? [
        { value: 'Warehouse', label: u('postLoadModal.warehouse', ''), icon: Warehouse },
        { value: 'Port', label: u('postLoadModal.portToPort', ''), icon: Ship },
        { value: 'Airport', label: u('postLoadModal.airportPlaceType', ''), icon: PlaneLanding },
      ]
    : placeTypeChoices(pickup ? 'pickupPlaceType' : 'deliveryPlaceType');
  const portLabel = rail
    ? u(pickup ? 'postLoadModal.railTerminalOfLoading' : 'postLoadModal.railTerminalOfDelivery', '')
    : container
      ? u(pickup ? 'postLoadModal.pol' : 'postLoadModal.pod', '')
      : u('postLoadModal.portToPort', '');
  const hasAddress =
    !(container && value.placeType === 'Port to Port') &&
    !(air && value.placeType === (pickup ? 'AOL / Airport of loading' : 'AOD / Airport of delivery'));
  const windowKey = pickup ? 'pickupWindow' : 'deliveryWindow';
  const invalidClass = (key: keyof RouteStopDraft) => stopInvalidClass(side, index, key);
  const renderLabel = (key: keyof RouteStopDraft) => stopFieldLabel(side, index, key);
  const onChange = (patch: Partial<RouteStopDraft>) => setDraft((current) => withStopPatch(current, side, index, patch));

  return (
    <SectionCard
      icon={pickup ? MapPin : Truck}
      title={total > 1 ? `${heading} ${index + 1}` : heading}
      subtitle={formSubtitle(lang, pickup ? 'pickup' : 'delivery')}
    >
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
        <div className={((container || air || (road && (value.placeType === 'Port' || value.placeType === 'Airport'))) ? '' : 'sm:col-span-2 ') + invalidClass('placeType')}>
          <Label>{typeLabel}</Label>
          <IconSelect
            icon={MapPin}
            placeholder={typeLabel}
            options={options}
            value={value.placeType}
            onChange={(placeType) => onChange({ placeType })}
          />
        </div>
        {(container || (road && value.placeType === 'Port')) && (
          <div className={invalidClass('port')}>
            <Label>{portLabel}</Label>
            {rail ? (
              <TextField
                value={value.port}
                onChange={(event) => onChange({ port: event.target.value })}
                placeholder={u('postLoadModal.railTerminalPlaceholder', '')}
              />
            ) : (
              <PortAutocompleteField
                value={value.port}
                onChange={(port) => onChange({ port })}
                onSelectPort={(port) =>
                  onChange({ port: `${port.port} - ${port.unlocode} - ${port.country}`, city: port.city, country: port.countryCode })
                }
                placeholder={u('postLoadModal.portSearchPlaceholder', '')}
              />
            )}
          </div>
        )}
        {(air || (road && value.placeType === 'Airport')) && (
          <div className={invalidClass('airport')}>
            <Label>{air ? u(pickup ? 'postLoadModal.aol' : 'postLoadModal.aod', '') : u('postLoadModal.airportPlaceType', '')}</Label>
            <AirportAutocompleteField
              value={value.airport}
              onChange={(airport) => onChange({ airport })}
              onSelectAirport={(airport) =>
                onChange({
                  airport: `${airport.name} (${airport.iata}) — ${airport.city}, ${airport.country}`,
                  city: airport.city,
                  country: airport.countryCode,
                })
              }
              placeholder={u('postLoadModal.airportSearchPlaceholder', '')}
            />
          </div>
        )}
        </div>
        {hasAddress && (
          <div className={invalidClass('address')}>
            <Label>
              {container
                ? u('postLoadModal.doorAddress', '')
                : u(pickup ? 'postLoadModal.pickupAddress' : 'postLoadModal.deliveryAddress', '')}
            </Label>
            <AddressAutocompleteField
              compact
              value={value.address}
              onChange={(address) => onChange({ address })}
              onSelectLocation={(location) =>
                onChange({
                  address: location.label,
                  city: location.city || value.city,
                  country: location.countryCode || value.country,
                  latitude: String(location.latitude),
                  longitude: String(location.longitude),
                })
              }
              placeholder={
                side === 'pickup' ? u('postLoadModal.pickupAddressPlaceholder', '') : u('postLoadModal.deliveryAddressPlaceholder', '')
              }
              onOpenMap={() => setAddressMap({ side, index })}
              mapButtonLabel={side === 'pickup' ? u('map.choosePickup', '') : u('map.chooseDelivery', '')}
              mapButtonIcon={MapGlyphIcon}
              accentClassName="text-primary"
            />
          </div>
        )}
        <div className="grid grid-cols-2 items-end gap-3">
          <div className={invalidClass('postalCode')}>
            {renderLabel('postalCode')}
            <TextField
              value={value.postalCode}
              onChange={(event) => onChange({ postalCode: event.target.value })}
              placeholder={u('postLoadModal.postalCodePlaceholder', '')}
            />
          </div>
          <div className={invalidClass('city')}>
            {renderLabel('city')}
            <TextField
              aria-invalid={!!invalidClass('city')}
              value={value.city}
              onChange={(event) => onChange({ city: event.target.value })}
              placeholder={u('postLoadModal.cityCountry', '')}
            />
          </div>
          <div className={'col-span-2 ' + invalidClass('country')}>
            {renderLabel('country')}
            <CountrySelect
              value={value.country}
              onChange={(country) => onChange({ country })}
              placeholder={u('postLoadModal.selectCountry', '')}
            />
          </div>
        </div>
        {road ? (
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className={invalidClass('date')}>
                {renderLabel('date')}
                <DateInput value={value.date} onChange={(date) => onChange({ date })} placeholder="dd.mm.yyyy" lang={lang} />
              </div>
              <div className={invalidClass('dateTo')}>
                <Label>{side === 'pickup' ? u('postLoadModal.pickupDateTo', '') : u('postLoadModal.deliveryDateTo', '')}</Label>
                <DateInput value={value.dateTo} onChange={(dateTo) => onChange({ dateTo })} placeholder="dd.mm.yyyy" lang={lang} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className={invalidClass('timeFrom')}>
                <Label>{side === 'pickup' ? u('postLoadModal.pickupTimeFrom', '') : u('postLoadModal.deliveryTimeFrom', '')}</Label>
                <TimeInput value={value.timeFrom} onChange={(timeFrom) => onChange({ timeFrom })} placeholder="hh:mm" />
              </div>
              <div className={invalidClass('timeTo')}>
                <Label>{side === 'pickup' ? u('postLoadModal.pickupTimeTo', '') : u('postLoadModal.deliveryTimeTo', '')}</Label>
                <TimeInput value={value.timeTo} onChange={(timeTo) => onChange({ timeTo })} placeholder="hh:mm" />
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 items-end gap-3">
            <div className={invalidClass('date')}>
              {pickup ? <Label>{u('postLoadModal.cargoReady', '')}</Label> : renderLabel('date')}
              <DateInput value={value.date} onChange={(date) => onChange({ date })} placeholder="dd.mm.yyyy" lang={lang} />
            </div>
            <div>
              <Label>{u('postLoadModal.' + windowKey, '')}</Label>
              <TextField
                icon={Clock3}
                value={draft[windowKey]}
                inputMode="numeric"
                placeholder={u('postLoadModal.windowPlaceholder', '')}
                onChange={(event) => setField(windowKey, formatTimeRangeMask(event.target.value))}
              />
            </div>
          </div>
        )}
      </div>
    </SectionCard>
  );
}

export function RouteStopsColumn({ form, side }: Props) {
  const stops = side === 'pickup' ? form.pickupStops : form.deliveryStops;
  const road = form.draft.transportType === 'road';
  return (
    <div className="min-w-0 space-y-3">
      {stops.map((value, index) => (
        <StopFields key={index} form={form} side={side} index={index} value={value} total={stops.length} />
      ))}
      {road && (
        <Button
          variant="outline"
          size="sm"
          className="h-9 w-full gap-2 bg-white text-primary dark:bg-slate-900"
          onClick={() => form.addStop(side)}
        >
          <Plus className="h-4 w-4" />
          {form.u(side === 'pickup' ? 'postLoadModal.addPickupStop' : 'postLoadModal.addDeliveryStop', '')}
        </Button>
      )}
    </div>
  );
}
