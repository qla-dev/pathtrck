import { formSubtitle } from '../../../lib/formSubtitles';
import { ClipboardCheck, ClipboardList, Coins, FileInput, Hash, ListChecks, Truck } from 'lucide-react';
import { Label, SectionCard, SelectField, TextField } from '../../modals/AddWarehouseModal/fields';
import { LoadMultiSelect } from '../../modals/PostLoadModal/LoadMultiSelect';
import { transportModes } from '../TransportFlowPanel';
import { OrderCustomerField } from './OrderCustomerField';
import { useOrderCopy } from './useOrderCopy';
import type { IntakeDraft, OrderIntake } from './useOrderIntake';

export function OrderDetails({ draft, form }: { draft: IntakeDraft; form: OrderIntake }) {
  const { lang, label, copy, mode, operation, search, select } = useOrderCopy();
  const { catalog, patch, options } = form;
  const kind = label('Vrsta zapisa', 'Eintragsart');
  const source = label('Izvor', 'Quelle');
  const department = label('Odjel', 'Abteilung');
  const currency = label('Valuta ponude', 'Angebotswährung');
  const title = label('Naziv naloga / upita', 'Auftrags- oder Anfragetitel');
  const track = label('Operacije koje pratite u FreightBooku', 'In FreightBook verfolgte Vorgänge');
  const choices = Object.entries(catalog).map(([id, name]) => ({ id, label: operation(id, name) }));

  return (
    <SectionCard
      icon={ClipboardList}
      title={label('Nalog / upit', 'Auftrag / Anfrage')}
      subtitle={formSubtitle(lang, 'orderDetails')}
    >
      <div className="grid gap-3 sm:grid-cols-6">
        <label className="min-w-0 sm:col-span-4">
          <Label required>{title}</Label>
          <TextField
            icon={ClipboardList}
            aria-label={title}
            placeholder={copy(
              'Unesite naziv naloga ili upita',
              'Enter an order or inquiry title',
              'Auftrags- oder Anfragetitel eingeben'
            )}
            required
            maxLength={255}
            value={draft.title}
            onChange={(event) => patch({ title: event.target.value })}
          />
        </label>
        <div className="min-w-0 sm:col-span-2">
          <Label>{kind}</Label>
          <SelectField
            icon={ClipboardCheck}
            aria-label={kind}
            value={draft.kind}
            onChange={(event) => patch({ kind: event.target.value === 'inquiry' ? 'inquiry' : 'order' })}
          >
            <option value="order">{label('Potvrđeni nalog', 'Bestätigter Auftrag')}</option>
            <option value="inquiry">{label('Upit', 'Anfrage')}</option>
          </SelectField>
        </div>
        <div className="min-w-0 sm:col-span-2">
          <Label>{source}</Label>
          <SelectField
            icon={FileInput}
            aria-label={source}
            value={draft.source}
            onChange={(event) => patch({ source: event.target.value === 'external' ? 'external' : 'manual' })}
          >
            <option value="manual">{label('Ručni unos', 'Manuelle Eingabe')}</option>
            <option value="external">{label('Eksterni nalog', 'Externer Auftrag')}</option>
          </SelectField>
        </div>
        <div className="min-w-0 sm:col-span-2">
          <Label>{department}</Label>
          <SelectField
            icon={Truck}
            aria-label={department}
            value={draft.department}
            onChange={(event) => patch({ department: event.target.value })}
          >
            {Object.entries(transportModes).map(([id, name]) => (
              <option key={id} value={id}>
                {mode(id, name)}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="min-w-0 sm:col-span-2">
          <Label>{currency}</Label>
          <SelectField
            icon={Coins}
            aria-label={currency}
            value={draft.intake_currency}
            onChange={(event) => patch({ intake_currency: event.target.value })}
          >
            {['BAM', 'EUR', 'USD', 'GBP', 'CHF'].map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="min-w-0 sm:col-span-3">
          <OrderCustomerField draft={draft} options={options} patch={patch} />
        </div>
        <label className="min-w-0 sm:col-span-3">
          <Label>{label('Eksterna referenca', 'Externe Referenz')}</Label>
          <TextField
            icon={Hash}
            maxLength={120}
            value={draft.external_reference}
            onChange={(event) => patch({ external_reference: event.target.value })}
          />
        </label>
        <div className="min-w-0 sm:col-span-6">
          <Label required>{track}</Label>
          <LoadMultiSelect
            label={track}
            icon={ListChecks}
            placeholder={choices.length ? select : '…'}
            searchLabel={search}
            options={choices}
            selected={choices.length ? draft.operations : []}
            disabled={!choices.length}
            onToggle={(id) =>
              patch({
                operations: draft.operations.includes(id)
                  ? draft.operations.filter((value) => value !== id)
                  : [...draft.operations, id],
              })
            }
          />
        </div>
      </div>
    </SectionCard>
  );
}
