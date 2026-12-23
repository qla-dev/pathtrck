import { formSubtitle } from '../../../lib/formSubtitles';
import {
  ArrowDownToLine,
  BadgeCheck,
  FileText,
  Landmark,
  Package,
  Pill,
  Radar,
  Route,
  ScanEye,
  ShieldAlert,
  ShieldCheck,
  Ship,
  ThermometerSnowflake,
  Wine,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { Label, SectionCard, SelectField, TextField } from '../AddWarehouseModal/fields';
import { LoadDocuments } from './LoadDocuments';
import { LoadMultiSelect } from './LoadMultiSelect';
import { isContainerTransport, type LoadDraft } from './types';
import type { PostLoadForm } from './usePostLoad';

type Flag = { [K in keyof LoadDraft]: LoadDraft[K] extends boolean ? K : never }[keyof LoadDraft];

export function requirementOptions({ u, draft, equipmentCovers }: PostLoadForm) {
  const container = isContainerTransport(draft.transportType);
  const road = draft.transportType === 'road';
  const storage = draft.transportType === 'warehouse';
  const options: { id: Flag; label: string; icon: LucideIcon }[] = [];
  const add = (id: Flag, key: string, icon: LucideIcon) => options.push({ id, label: u('postLoadModal.' + key, ''), icon });
  if (road) add('cmrRequired', 'cmr', FileText);
  if (!container) {
    add('requiresAdr', draft.transportType === 'air' ? 'dgr' : 'adr', ShieldAlert);
    if (!equipmentCovers('requiresTailLift')) add('requiresTailLift', 'tailLift', ArrowDownToLine);
  }
  add('urgent', 'urgent', Zap);
  if (road) {
    add('tollRoadsIncluded', 'tollRoads', Route);
    add('ferryIncluded', 'ferry', Ship);
    add('palletExchangeRequired', 'palletExchange', Package);
  }
  if (!equipmentCovers('customsRequired')) add('customsRequired', 'customs', Landmark);
  add(storage ? 'warehouseRequiresInsurance' : 'insuranceRequired', 'insurance', ShieldCheck);
  add('certificationRequired', 'certification', BadgeCheck);
  if (!equipmentCovers('inspectionServicesRequired')) add('inspectionServicesRequired', 'inspectionServices', ScanEye);
  add('mustBeTrackable', 'mustBeTrackable', Radar);
  if (storage) {
    add('warehouseRequiresCustomsBonded', 'warehouseCustomsBonded', Landmark);
    add('warehouseRequiresRacking', 'warehouseRacking', Package);
    add('warehouseRequiresSecurity', 'warehouseSecurity', ShieldCheck);
    add('warehouseFoodPharma', 'foodPharma', Pill);
    add('warehouseFragile', 'fragileGoods', Wine);
  }
  return options;
}

export function RequirementsFields({ form }: { form: PostLoadForm }) {
  const {
    draft,
    u,
    setField,
    fieldLabel,
    fieldChoices,
    fieldTitle,
    fieldExample,
    invalidFields,
    optionIcon,
    toggleSelection,
    editLoadId,
    draftId,
  } = form;
  const options = requirementOptions(form);
  const choices = fieldChoices('characteristics');
  const selected = (name: string) => choices.some((choice) => choice.value === name) && draft.characteristics.includes(name);
  const placeholder = u('postLoadModal.pleaseSelect', '');
  const searchLabel = u('common.search', 'Search');

  return (
    <SectionCard
      icon={ShieldCheck}
      title={u('postLoadModal.characteristicsAndRequirements', '')}
      subtitle={formSubtitle(form.lang, 'requirements')}
      className="grow"
      fill
    >
      <div className="my-auto space-y-3">
        <div
          className={
            isContainerTransport(draft.transportType) || draft.temperatureControlled
              ? 'grid items-end gap-3 sm:grid-cols-2'
              : 'grid items-end gap-3 sm:grid-cols-3'
          }
        >
          <div>
            <Label>{u('postLoadModal.characteristics', '')}</Label>
            <LoadMultiSelect
              icon={Package}
              label={u('postLoadModal.characteristics', '')}
              placeholder={placeholder}
              searchLabel={searchLabel}
              options={choices.map(({ value: id, label }) => ({ id, label, icon: optionIcon(id) }))}
              selected={draft.characteristics}
              onToggle={(id) => toggleSelection('characteristics', id)}
            />
          </div>
          <div>
            <Label>{u('postLoadModal.requirements', '')}</Label>
            <LoadMultiSelect
              icon={ShieldCheck}
              label={u('postLoadModal.requirements', '')}
              placeholder={placeholder}
              searchLabel={searchLabel}
              options={options}
              selected={options.filter(({ id }) => draft[id]).map(({ id }) => id)}
              onToggle={(id) => setField(id, !draft[id])}
            />
          </div>
          {!isContainerTransport(draft.transportType) && (
            <div>
              {fieldLabel('temperatureControlled')}
              <SelectField
                icon={ThermometerSnowflake}
                aria-label={fieldTitle('temperatureControlled')}
                value={String(draft.temperatureControlled)}
                onChange={(event) => setField('temperatureControlled', event.target.value === 'true')}
              >
                <option value="false">{u('common.no', '')}</option>
                <option value="true">{u('common.yes', '')}</option>
              </SelectField>
            </div>
          )}
          {draft.temperatureControlled && (
            <div className="grid grid-cols-2 items-end gap-2">
              {(['temperatureMin', 'temperatureMax'] as const).map((key) => (
                <div key={key}>
                  <Label>{u('postLoadModal.' + key, '')}</Label>
                  <TextField
                    type="number"
                    value={draft[key]}
                    invalid={invalidFields.has(key)}
                    onChange={(event) => setField(key, event.target.value)}
                    placeholder={fieldExample(key)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
        {draft.transportType === 'road' && (editLoadId || draftId) && (
          <LoadDocuments type="CMR" loadId={editLoadId} draftId={draftId} u={u} />
        )}
        {selected('DG / IMO') && (
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label>{u('postLoadModal.dgUnNumber', '')}</Label>
              <TextField
                value={draft.dgUnNumber}
                onChange={(e) => setField('dgUnNumber', e.target.value)}
                placeholder={fieldExample('dgUnNumber')}
              />
            </div>
            <div className="space-y-1">
              <Label>{u('postLoadModal.dgImoClass', '')}</Label>
              <TextField
                value={draft.dgImoClass}
                onChange={(e) => setField('dgImoClass', e.target.value)}
                placeholder={fieldExample('dgImoClass')}
              />
            </div>
            <div className="space-y-1">
              <Label>{fieldTitle('dgPackingGroup')}</Label>
              <SelectField
                aria-label={fieldTitle('dgPackingGroup')}
                value={draft.dgPackingGroup}
                onChange={(e) => setField('dgPackingGroup', e.target.value)}
              >
                <option value="">{u('postLoadModal.pleaseSelect', '')}</option>
                {fieldChoices('dgPackingGroup').map((choice) => (
                  <option key={choice.value} value={choice.value}>
                    {choice.label}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="col-span-2 space-y-1">
              <Label>{u('postLoadModal.dgProperShippingName', '')}</Label>
              <TextField value={draft.dgProperShippingName} onChange={(e) => setField('dgProperShippingName', e.target.value)} />
            </div>
          </div>
        )}
        {selected('OOG') && (
          <div className="space-y-2">
            <div>
              <Label>{u('postLoadModal.oogGauge', '')}</Label>
              <SelectField
                aria-label={u('postLoadModal.oogGauge', '')}
                value={draft.oogInGauge}
                onChange={(event) => setField('oogInGauge', event.target.value)}
              >
                <option value="">{placeholder}</option>
                <option value="in_gauge">{u('postLoadModal.inGauge', '')}</option>
                <option value="out_of_gauge">{u('postLoadModal.outOfGauge', '')}</option>
              </SelectField>
            </div>
            {draft.oogInGauge === 'out_of_gauge' && (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label>{u('postLoadModal.oogLength', '')}</Label>
                  <TextField type="number" min="0" value={draft.oogLengthM} onChange={(e) => setField('oogLengthM', e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>{u('postLoadModal.oogWidth', '')}</Label>
                  <TextField type="number" min="0" value={draft.oogWidthM} onChange={(e) => setField('oogWidthM', e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>{u('postLoadModal.oogHeight', '')}</Label>
                  <TextField type="number" min="0" value={draft.oogHeightM} onChange={(e) => setField('oogHeightM', e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>{u('postLoadModal.oogWeight', '')}</Label>
                  <TextField
                    type="number"
                    min="0"
                    value={draft.oogWeightKg}
                    onChange={(e) => setField('oogWeightKg', e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </SectionCard>
  );
}
