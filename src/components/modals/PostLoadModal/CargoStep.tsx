import { formSubtitle } from '../../../lib/formSubtitles';
import { Banknote, Boxes, Layers, Package, Plus, Route, Truck, UserRound, Warehouse } from 'lucide-react';
import { CustomerSelect } from '../../customer/CustomerSelect';
import { IconSelect } from '../../ui/IconSelect';
import { Label, SectionCard, SelectField, TextField } from '../AddWarehouseModal/fields';
import { WAREHOUSE_STORAGE_TYPE_OPTIONS } from '../loadFormOptions';
import type { ScanFieldPatch } from '../scanFieldRows';
import { CustomsDocumentsPanel } from './CustomsDocumentsPanel';
import { EquipmentFields } from './EquipmentFields';
import { GoodsSearch } from './GoodsSearch';
import { PackagingFields, applyPackagingPatch } from './PackagingFields';
import { RequirementsFields } from './RequirementsFields';
import type { LoadDraft } from './types';
import type { PostLoadForm } from './usePostLoad';

export function CargoStep({ form }: { form: PostLoadForm }) {
  const {
    u,
    draft,
    setField,
    setDraft,
    fieldLabel,
    titleLabel,
    fieldOptions,
    fieldChoices,
    fieldTitle,
    fieldExample,
    setPackagingOpen,
    invalidClass,
    invalidFields,
    transportOptions,
    lockedTransportType,
    changeTransport,
    opsCompanyId,
    opsKind,
    setOpsKind,
    lang,
  } = form;
  const storage = draft.transportType === 'warehouse';
  const typeFieldSpan = storage || lockedTransportType ? 'col-span-full' : 'max-sm:col-span-full';
  const local = ['bs', 'hr', 'sr'].includes(lang);
  const recordType = lang === 'de' ? 'Eintragsart' : local ? 'Vrsta zapisa' : 'Record type';

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-3">
        <SectionCard
          icon={Route}
          title={u('postLoadModal.step.cargo', '')}
          subtitle={formSubtitle(lang, opsCompanyId ? 'order' : storage ? 'storageRequest' : 'shipment')}
        >
          <div className="grid grid-cols-2 items-end gap-3">
            <div className={lockedTransportType ? 'col-span-full' : ''}>
              {fieldLabel('loadTitle')}
              <TextField
                icon={Package}
                aria-label={titleLabel}
                required
                value={draft.loadTitle}
                aria-invalid={invalidFields.has('loadTitle')}
                invalid={invalidFields.has('loadTitle')}
                placeholder={opsCompanyId ? titleLabel : u('postLoadModal.titlePlaceholder', '')}
                onChange={(event) => setField('loadTitle', event.target.value)}
              />
            </div>
            {!lockedTransportType && (
              <div>
                <Label>{u('postLoadModal.transportType', '')}</Label>
                <IconSelect
                  icon={Truck}
                  className="max-[360px]:[&>button]:gap-1 max-[360px]:[&>button]:px-2"
                  value={draft.transportType}
                  placeholder={u('postLoadModal.transportType', '')}
                  options={transportOptions.map(({ id, label, icon }) => ({ value: id, label, icon }))}
                  onChange={(value) => {
                    const option = transportOptions.find((item) => item.id === value);
                    if (option) changeTransport(option.id);
                  }}
                />
              </div>
            )}
            <div className={typeFieldSpan}>
              {storage ? (
                <>
                  <Label>{u('postLoadModal.warehouseStorageType', '')}</Label>
                  <SelectField
                    icon={Warehouse}
                    aria-label={u('postLoadModal.warehouseStorageType', '')}
                    value={draft.warehouseStorageType}
                    invalid={invalidFields.has('warehouseStorageType')}
                    onChange={(event) => setField('warehouseStorageType', event.target.value)}
                  >
                    {WAREHOUSE_STORAGE_TYPE_OPTIONS.map((value) => (
                      <option key={value} value={value}>
                        {u(`postLoadModal.storageType.${value}`, value)}
                      </option>
                    ))}
                  </SelectField>
                </>
              ) : (
                <>
                  <Label>{u('postLoadModal.cargoModel', '')}</Label>
                  <IconSelect
                    icon={Boxes}
                    value={draft.cargoType}
                    placeholder={u('postLoadModal.cargoModel', '')}
                    options={fieldOptions('cargoType', Boxes)}
                    onChange={(value) => setField('cargoType', value)}
                  />
                </>
              )}
            </div>
            {opsCompanyId && (
              <div className={typeFieldSpan}>
                <Label>{recordType}</Label>
                <SelectField aria-label={recordType} value={opsKind} onChange={(event) => setOpsKind(event.target.value)}>
                  <option value="order">{lang === 'de' ? 'Auftrag' : local ? 'Potvrđeni nalog' : 'Confirmed order'}</option>
                  <option value="inquiry">{lang === 'de' ? 'Anfrage' : local ? 'Upit' : 'Inquiry'}</option>
                </SelectField>
              </div>
            )}
            {!storage && (
              <div
                title={u('postLoadModal.consigneeHelp', '')}
                className={`${opsCompanyId || lockedTransportType ? 'col-span-full' : 'max-sm:col-span-full'} min-w-0 [&>div>button]:h-9 [&>div>button]:rounded-lg [&>div>button]:bg-white [&>div>button]:text-xs dark:[&>div>button]:bg-slate-950`}
              >
                {fieldLabel('consignee', 'postLoadModal.consignee')}
                <CustomerSelect
                  compact
                  required
                  value={draft.consignee}
                  onChange={(option) => setField('consignee', option)}
                  placeholder={u('postLoadModal.pleaseSelect', '')}
                />
              </div>
            )}
          </div>
        </SectionCard>
        <EquipmentFields form={form} />
        <RequirementsFields form={form} />
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <SectionCard
          icon={Package}
          title={u('postLoadModal.goodsSpecifications', '')}
          subtitle={formSubtitle(lang, 'goods')}
          className="grow"
          fill
        >
          <div className="flex flex-1 flex-col justify-between gap-3">
            <GoodsSearch form={form} />
            <PackagingFields
              value={draft}
              onChange={(patch) => setDraft((current) => applyPackagingPatch(current, patch))}
              u={u}
              fieldOptions={fieldOptions}
              fieldExample={fieldExample}
              fieldTitle={fieldTitle}
              renderLabel={(field) => fieldLabel(field as keyof ScanFieldPatch & keyof LoadDraft)}
              invalidClass={(field) => invalidClass(field as keyof LoadDraft)}
              packagingTrailing={
                <button
                  type="button"
                  onClick={() => setPackagingOpen(true)}
                  className="mb-1 inline-flex cursor-pointer items-center gap-1 text-right text-[11px] font-semibold text-primary"
                >
                  <Plus className="h-2.5 w-2.5" />
                  {draft.extraPackaging.length
                    ? u('postLoadModal.morePackagingCount', '+:count more packaging').replace(
                        ':count',
                        String(draft.extraPackaging.length)
                      )
                    : u('postLoadModal.morePackaging', 'More packaging?')}
                </button>
              }
            />
            <div className="grid items-end gap-3 border-t border-slate-200 pt-3 dark:border-slate-800 sm:grid-cols-2">
              <div>
                <Label>{u('postLoadModal.declaredValue', '')}</Label>
                <div className="grid grid-cols-[1fr_6rem] gap-2">
                  <TextField
                    icon={Banknote}
                    type="number"
                    step="100"
                    min="0"
                    value={draft.declaredValue}
                    invalid={invalidFields.has('declaredValue')}
                    onChange={(event) => setField('declaredValue', event.target.value)}
                    placeholder={fieldExample('declaredValue')}
                  />
                  <SelectField
                    aria-label={u('postLoadModal.currency', '')}
                    value={draft.shipmentValueCurrency}
                    onChange={(event) => setField('shipmentValueCurrency', event.target.value)}
                  >
                    {fieldChoices('freightCurrency').map((choice) => (
                      <option key={choice.value} value={choice.value}>
                        {choice.label}
                      </option>
                    ))}
                  </SelectField>
                </div>
              </div>
              <div>
                <Label>{u('postLoadModal.additionalInfo', '')}</Label>
                <SelectField
                  icon={Layers}
                  aria-label={u('postLoadModal.additionalInfo', '')}
                  value={draft.additionalInfo}
                  onChange={(event) => setField('additionalInfo', event.target.value)}
                >
                  <option value="">{u('postLoadModal.pleaseSelect', '')}</option>
                  {['Stackable', 'Top load only', 'Non-stackable'].map((value) => (
                    <option key={value} value={value}>
                      {u(value, value)}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>
          </div>
        </SectionCard>
        <CustomsDocumentsPanel
          hsCodes={draft.hsCodes.map((item) => item.code)}
          documents={draft.customsDocuments}
          onChange={(documents) => setField('customsDocuments', documents)}
          lang={lang}
        />
      </div>
    </div>
  );
}
