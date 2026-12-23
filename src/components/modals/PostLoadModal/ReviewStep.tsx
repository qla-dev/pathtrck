import { formSubtitle } from '../../../lib/formSubtitles';
import { Barcode, CheckCircle2, ClipboardCheck, Package, Route, UserRound } from 'lucide-react';
import { containerLabel } from '../../../data/seaContainers';
import { bodyRequirementLabel } from '../../fleet/vehicleRegistry';
import { Label, SectionCard, TextField } from '../AddWarehouseModal/fields';
import { deriveGoodsTypeName } from '../scanFieldRows';
import { deriveAirTransportMode } from './payload';
import { requirementOptions } from './RequirementsFields';
import { SummaryRow } from './SummaryRow';
import { isContainerTransport } from './types';
import type { PostLoadForm } from './usePostLoad';

export function ReviewStep({ form }: { form: PostLoadForm }) {
  const { draft, u, lang, fieldChoices, fieldLabel, setField, routeStops, transportOptions } = form;
  const storage = draft.transportType === 'warehouse';
  const selectedPackageType = fieldChoices('quantityMeasure').find((choice) => choice.value === draft.quantityMeasure);
  const requirements = requirementOptions(form)
    .filter((option) => draft[option.id])
    .map((option) => option.label);
  const readiness = [
    ...(storage
      ? [draft.deliveryCity, draft.deliveryDate, draft.pallets || draft.volumeM3]
      : [draft.pickupCity, draft.deliveryCity, draft.pickupDate, draft.deliveryDate, draft.weightKg]),
    draft.loadTitle,
    draft.budget || draft.receivePriceProposals,
    draft.contactName,
    draft.contactPhone || draft.contactMobile || draft.contactEmail,
  ];
  const percent = Math.round((100 * readiness.filter(Boolean).length) / readiness.length);
  const list = (key: string, values: string[]) => {
    const choices = fieldChoices(key);
    return (
      values.map((value) => choices.find((choice) => choice.value === value)?.label ?? value).join(', ') || u('postLoadModal.none', '')
    );
  };

  return (
    <div className="grid items-start gap-3 lg:grid-cols-2">
      <div className="min-w-0 space-y-3 [overflow-wrap:anywhere]">
        <SectionCard
          icon={Route}
          title={u('postLoadModal.step.route', '')}
          subtitle={formSubtitle(lang, storage ? 'storageReview' : 'routeReview')}
        >
          {storage ? (
            <>
              <SummaryRow
                label={u('postLoadModal.storageTarget', '')}
                value={
                  draft.storageTarget === 'own'
                    ? draft.warehouseName || u('postLoadModal.storageTargetOwn', '')
                    : u('postLoadModal.storageTargetExchange', '')
                }
              />
              <SummaryRow
                label={u('postLoadModal.warehouseStorageType', '')}
                value={u(`postLoadModal.storageType.${draft.warehouseStorageType}`, draft.warehouseStorageType)}
              />
              <SummaryRow
                label={u('postLoadModal.warehousePreferredLocation', '')}
                value={`${draft.deliveryCity || '—'}, ${draft.deliveryCountry || '—'}`}
              />
              <SummaryRow
                label={u('postLoadModal.warehouseDuration', '')}
                value={
                  draft.warehouseIsOngoing
                    ? `${draft.deliveryDate || '—'} · ${u('postLoadModal.warehouseOngoing', '')}`
                    : `${draft.deliveryDate || '—'}${draft.deliveryDateTo ? ` - ${draft.deliveryDateTo}` : ''}`
                }
              />
            </>
          ) : (
            <>
              <SummaryRow label={u('postLoadModal.consignee', '')} value={draft.consignee?.text || '—'} />
              {/* Every stop, so a multi-drop road route is reviewed as the trip it is. */}
              <SummaryRow
                label={u('postLoadModal.routeSummary', '')}
                value={routeStops.map(({ stop }) => stop.city || stop.address || '—').join(' → ')}
              />
              <SummaryRow
                label={u('postLoadModal.transportType', '')}
                value={transportOptions.find((option) => option.id === draft.transportType)?.label || draft.transportType}
              />
              {draft.transportType === 'air' && (
                <SummaryRow
                  label={u('postLoadModal.transportMode', '')}
                  value={
                    {
                      'Airport to Airport': u('postLoadModal.transportModeAirportToAirport', ''),
                      'Address to Airport': u('postLoadModal.transportModeAddressToAirport', ''),
                      'Airport to Address': u('postLoadModal.transportModeAirportToAddress', ''),
                      'Air Freight + Last-Mile Delivery': u('postLoadModal.transportModeAirFreightLastMile', ''),
                    }[deriveAirTransportMode(draft.pickupPlaceType, draft.deliveryPlaceType)]
                  }
                />
              )}
              {draft.transportType === 'air' && <SummaryRow label={u('postLoadModal.aol', '')} value={draft.pickupAirport || '—'} />}
              {draft.transportType === 'air' && <SummaryRow label={u('postLoadModal.aod', '')} value={draft.deliveryAirport || '—'} />}
              {isContainerTransport(draft.transportType) && (
                <SummaryRow
                  label={draft.transportType === 'rail' ? u('postLoadModal.railTerminalOfLoading', '') : u('postLoadModal.pol', '')}
                  value={draft.pickupPort || '—'}
                />
              )}
              {isContainerTransport(draft.transportType) && (
                <SummaryRow
                  label={draft.transportType === 'rail' ? u('postLoadModal.railTerminalOfDelivery', '') : u('postLoadModal.pod', '')}
                  value={draft.deliveryPort || '—'}
                />
              )}
              {isContainerTransport(draft.transportType) && (
                <SummaryRow
                  label={draft.transportType === 'rail' ? u('postLoadModal.railTransitTime', '') : u('postLoadModal.transitTime', '')}
                  value={draft.transitDays ? `${draft.transitDays} ${u('postLoadModal.transitDays', '')}` : '—'}
                />
              )}
              <SummaryRow
                label={u('postLoadModal.pickupSummary', '')}
                value={`${draft.pickupCountry} · ${draft.pickupDate || '—'}${draft.pickupDateTo ? ` - ${draft.pickupDateTo}` : ''}${draft.pickupTimeFrom ? ` · ${draft.pickupTimeFrom}` : ''}${draft.pickupTimeTo ? ` - ${draft.pickupTimeTo}` : ''}`}
              />
              <SummaryRow
                label={u('postLoadModal.deliverySummary', '')}
                value={`${draft.deliveryCountry} · ${draft.deliveryDate || '—'}${draft.deliveryDateTo ? ` - ${draft.deliveryDateTo}` : ''}${draft.deliveryTimeFrom ? ` · ${draft.deliveryTimeFrom}` : ''}${draft.deliveryTimeTo ? ` - ${draft.deliveryTimeTo}` : ''}`}
              />
            </>
          )}
        </SectionCard>
        <SectionCard
          icon={Package}
          title={u('postLoadModal.goodsSpecifications', '')}
          subtitle={formSubtitle(lang, 'goodsReview')}
        >
          <SummaryRow label={u('postLoadModal.titleSummary', '')} value={draft.loadTitle || '—'} />
          <SummaryRow label={u('postLoadModal.cargoSummary', '')} value={deriveGoodsTypeName(draft.hsCodes, draft.goodsType) || '—'} />
          <SummaryRow
            label={u('postLoadModal.specsSummary', '')}
            value={`${draft.lengthM || '—'} ${draft.lengthUnit} × ${draft.widthM || '—'} ${draft.widthUnit} × ${draft.heightM || '—'} ${draft.heightUnit} · ${draft.weightKg || '—'} ${draft.weightUnit} · ${draft.volumeM3 || '—'} CBM · ${draft.additionalInfo || u('postLoadModal.none', '')}`}
          />
          <SummaryRow
            label={u('postLoadModal.packagingMethod', '')}
            value={`${selectedPackageType?.label || draft.quantityMeasure || '—'} · ${draft.pallets || '—'} ${u('postLoadModal.unitsShort', '')}`}
          />
          {draft.extraPackaging.map((entry, index) => (
            <SummaryRow
              key={index}
              label={u('postLoadModal.packagingLine', 'Packaging') + ' ' + (index + 2)}
              value={`${entry.pallets || '—'} × ${entry.quantityMeasure || '—'} · ${entry.weightKg || '—'} ${entry.weightUnit} · ${entry.volumeM3 || '—'} CBM`}
            />
          ))}
          {isContainerTransport(draft.transportType) ? (
            <SummaryRow
              label={u('postLoadModal.containerTypesSummary', '')}
              value={
                draft.containerSelections.length
                  ? draft.containerSelections.map((row) => `${row.quantity}x ${containerLabel(row.type, lang)}`).join(', ')
                  : u('postLoadModal.none', '')
              }
            />
          ) : (
            draft.transportType === 'road' && (
              <SummaryRow
                label={u('postLoadModal.vehicleSummary', '')}
                value={`${draft.vehicleType} · ${draft.bodyTypes.map((value) => bodyRequirementLabel(lang, value)).join(', ') || u('postLoadModal.none', '')}`}
              />
            )
          )}
          <SummaryRow
            label={u(storage ? 'postLoadModal.warehouseServices' : 'postLoadModal.loadingEquipment', '')}
            value={list('loadingEquipment', draft.loadingEquipment)}
          />
          {storage && (
            <SummaryRow
              label={u('postLoadModal.warehouseEquipment', '')}
              value={draft.warehouseEquipment.map((value) => u('postLoadModal.warehouseEquipment.' + value, value)).join(', ')}
            />
          )}
          {!!draft.characteristics.length && (
            <SummaryRow label={u('postLoadModal.characteristics', '')} value={list('characteristics', draft.characteristics)} />
          )}
          <SummaryRow label={u('postLoadModal.requirements', '')} value={requirements.join(', ') || u('postLoadModal.none', '')} />
        </SectionCard>
      </div>
      <div className="min-w-0 space-y-3 [overflow-wrap:anywhere]">
        <SectionCard
          icon={UserRound}
          title={u('postLoadModal.step.contact', '')}
          subtitle={formSubtitle(lang, 'contactReview')}
        >
          {storage ? (
            <SummaryRow
              label={u('postLoadModal.paymentSummary', '')}
              value={`${draft.budget || '—'} ${draft.freightCurrency} / ${u(`postLoadModal.rateUnit.${draft.warehouseRateUnit}`, draft.warehouseRateUnit)}`}
            />
          ) : (
            <SummaryRow
              label={u('postLoadModal.paymentSummary', '')}
              value={
                isContainerTransport(draft.transportType)
                  ? `${draft.budget || '—'} ${draft.freightCurrency} · ${draft.seaPaymentTerms || '—'}`
                  : `${draft.budget || '—'} ${draft.freightCurrency} · ${draft.paymentDueDays || '—'} ${u('postLoadModal.days', '')}`
              }
            />
          )}
          <SummaryRow label={u('postLoadModal.incoterm', '')} value={draft.incoterm || '—'} />
          <SummaryRow
            label={u('postLoadModal.contactSummary', '')}
            value={[draft.contactName, draft.contactPhone || draft.contactMobile || draft.contactEmail].filter(Boolean).join(' · ')}
          />
          <SummaryRow
            label={u('postLoadModal.supplierContact', '')}
            value={[draft.supplierName, draft.supplierEmail, draft.supplierPhone, draft.supplierMobile, draft.supplierFax]
              .filter(Boolean)
              .join(' · ')}
          />
        </SectionCard>
        <SectionCard
          icon={Barcode}
          title={u('postLoadModal.step.review', '')}
          subtitle={u('postLoadModal.bookingReferenceHint', '')}
        >
          {fieldLabel('bookingReference', 'postLoadModal.bookingReference')}
          <TextField
            icon={Barcode}
            value={draft.bookingReference}
            onChange={(event) => setField('bookingReference', event.target.value)}
            placeholder={u('postLoadModal.bookingReferencePlaceholder', '')}
          />
        </SectionCard>
        <SectionCard
          icon={ClipboardCheck}
          title={u('postLoadModal.quickCheck', '')}
          subtitle={u('postLoadModal.marketReadinessDesc', '')}
        >
          <Label>
            {u('postLoadModal.marketReadiness', '')} · {percent}%
          </Label>
          {[1, 2, 3].map((item) => (
            <p key={item} className="mt-1 flex items-center gap-2 text-xs">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary" />
              {u('postLoadModal.quickCheck' + item, '')}
            </p>
          ))}
        </SectionCard>
      </div>
    </div>
  );
}
