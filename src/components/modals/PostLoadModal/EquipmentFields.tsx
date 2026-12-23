import { formSubtitle } from '../../../lib/formSubtitles';
import { Container, FileText, Forklift, Plane, Plus, Truck, Warehouse, X } from 'lucide-react';
import { SEA_CONTAINER_TYPES, containerLabel } from '../../../data/seaContainers';
import { bodyRequirementLabel } from '../../fleet/vehicleRegistry';
import { Button } from '../../ui/Button';
import { IconSelect } from '../../ui/IconSelect';
import { Label, SectionCard, SelectField, TextField } from '../AddWarehouseModal/fields';
import {
  AIR_SPECIAL_REQUIREMENT_OPTIONS,
  AIR_TAIL_LIFT_REQUIREMENT,
  BODY_TYPE_OPTIONS,
  VEHICLE_OPTIONS,
  WAREHOUSE_EQUIPMENT_OPTIONS,
} from '../loadFormOptions';
import { LoadMultiSelect } from './LoadMultiSelect';
import { isContainerTransport } from './types';
import type { PostLoadForm } from './usePostLoad';

export function EquipmentFields({ form }: { form: PostLoadForm }) {
  const {
    u,
    draft,
    lang,
    setField,
    fieldLabel,
    fieldChoices,
    optionIcon,
    toggleSelection,
    addContainerSelection,
    updateContainerSelection,
    removeContainerSelection,
  } = form;
  const storage = draft.transportType === 'warehouse';
  const container = isContainerTransport(draft.transportType);
  const loading = u(
    storage ? 'postLoadModal.warehouseServices' : container ? 'postLoadModal.handlingRequirements' : 'postLoadModal.loadingEquipment',
    ''
  );
  const airOptions =
    draft.pickupPlaceType === 'Address' || draft.deliveryPlaceType === 'Address + Last Mile Delivery'
      ? [...AIR_SPECIAL_REQUIREMENT_OPTIONS, AIR_TAIL_LIFT_REQUIREMENT]
      : AIR_SPECIAL_REQUIREMENT_OPTIONS;
  const placeholder = u('postLoadModal.pleaseSelect', '');
  const searchLabel = u('common.search', 'Search');
  const documentLabel = u(draft.transportType === 'rail' ? 'postLoadModal.railDocumentType' : 'postLoadModal.blType', '');

  return (
    <SectionCard
      icon={storage ? Warehouse : Truck}
      title={u('postLoadModal.equipmentTitle', '')}
      subtitle={formSubtitle(lang, storage ? 'storageEquipment' : 'equipment')}
    >
      <div className="grid items-end gap-3 sm:grid-cols-2">
        {draft.transportType === 'road' && (
          <>
            <div>
              {fieldLabel('vehicleType')}
              <SelectField
                icon={Truck}
                aria-label={u('postLoadModal.vehicleType', '')}
                value={draft.vehicleType}
                onChange={(event) => setField('vehicleType', event.target.value)}
              >
                {VEHICLE_OPTIONS.map((value) => (
                  <option key={value} value={value}>
                    {u(value, value)}
                  </option>
                ))}
              </SelectField>
            </div>
            <div>
              {fieldLabel('bodyTypes')}
              <LoadMultiSelect
                icon={Truck}
                label={u('postLoadModal.bodyTypes', '')}
                placeholder={placeholder}
                searchLabel={searchLabel}
                options={BODY_TYPE_OPTIONS.map((id) => ({ id, label: bodyRequirementLabel(lang, id), icon: optionIcon(id) }))}
                selected={draft.bodyTypes}
                onToggle={(id) => toggleSelection('bodyTypes', id)}
              />
            </div>
          </>
        )}
        <div className={draft.transportType === 'road' || draft.transportType === 'air' ? 'sm:col-span-2' : ''}>
          <Label>{loading}</Label>
          <LoadMultiSelect
            icon={Forklift}
            label={loading}
            placeholder={placeholder}
            searchLabel={searchLabel}
            options={fieldChoices('loadingEquipment').map(({ value: id, label }) => ({ id, label, icon: optionIcon(id) }))}
            selected={draft.loadingEquipment}
            onToggle={(id) => toggleSelection('loadingEquipment', id)}
          />
        </div>
        {storage && (
          <div>
            <Label>{u('postLoadModal.warehouseEquipment', '')}</Label>
            <LoadMultiSelect
              icon={Warehouse}
              label={u('postLoadModal.warehouseEquipment', '')}
              placeholder={placeholder}
              searchLabel={searchLabel}
              options={WAREHOUSE_EQUIPMENT_OPTIONS.map((id) => ({
                id,
                label: u(`postLoadModal.warehouseEquipment.${id}`, id),
                icon: optionIcon(id),
              }))}
              selected={draft.warehouseEquipment}
              onToggle={(id) => toggleSelection('warehouseEquipment', id)}
            />
          </div>
        )}
        {draft.transportType === 'air' && (
          <>
            <div>
              <Label>{u('postLoadModal.specialRequirements', '')}</Label>
              <LoadMultiSelect
                icon={Plane}
                label={u('postLoadModal.specialRequirements', '')}
                placeholder={placeholder}
                searchLabel={searchLabel}
                options={airOptions.map((id) => ({ id, label: u(id, id), icon: optionIcon(id) }))}
                selected={draft.specialRequirements}
                onToggle={(id) => toggleSelection('specialRequirements', id)}
              />
            </div>
            <div>
              <Label>{u('postLoadModal.deliveryProof', '')}</Label>
              <SelectField
                icon={FileText}
                aria-label={u('postLoadModal.deliveryProof', '')}
                value={draft.deliveryProof}
                onChange={(event) => setField('deliveryProof', event.target.value)}
              >
                <option value="">{placeholder}</option>
                <option value="POD">POD</option>
                <option value="AOD">AOD</option>
              </SelectField>
            </div>
          </>
        )}
        {container && (
          <>
            <div>
              <Label>{documentLabel}</Label>
              <SelectField
                icon={FileText}
                aria-label={documentLabel}
                value={draft.blType}
                onChange={(event) => setField('blType', event.target.value)}
              >
                <option value="">{placeholder}</option>
                {fieldChoices('blType').map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>{u('postLoadModal.containerTypes', '')}</Label>
              {draft.containerSelections.map((row, index) => (
                <div key={index} className="grid grid-cols-[1fr_4.5rem_auto] items-center gap-2">
                  <IconSelect
                    icon={Container}
                    searchable
                    searchPlaceholder={searchLabel}
                    value={row.type}
                    placeholder={u('postLoadModal.containerTypes', '')}
                    options={SEA_CONTAINER_TYPES.map((item) => ({
                      value: item.code,
                      label: containerLabel(item.code, lang),
                      icon: Container,
                    }))}
                    onChange={(type) => updateContainerSelection(index, { type })}
                  />
                  <TextField
                    type="number"
                    min="1"
                    aria-label={u('postLoadModal.qty', '')}
                    value={row.quantity}
                    onChange={(event) => updateContainerSelection(index, { quantity: event.target.value })}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={u('common.remove', 'Remove')}
                    onClick={() => removeContainerSelection(index)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={addContainerSelection}>
                <Plus className="mr-1 h-4 w-4" />
                {u('postLoadModal.addContainerType', '')}
              </Button>
            </div>
          </>
        )}
      </div>
    </SectionCard>
  );
}
