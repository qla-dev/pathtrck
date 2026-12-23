import { formSubtitle } from '../../../lib/formSubtitles';
import { Banknote, Building2, Clock3, Coins, Eye, Handshake, Mail, Phone, Printer, Smartphone, UserRound } from 'lucide-react';
import { IconSelect } from '../../ui/IconSelect';
import { Label, SectionCard, SelectField, TextField } from '../AddWarehouseModal/fields';
import { CONTACT_OPTIONS, INCOTERM_OPTIONS, SEA_PAYMENT_TERMS_OPTIONS, WAREHOUSE_RATE_UNIT_OPTIONS } from '../loadFormOptions';
import { Textarea } from './FormFields';
import { LoadMultiSelect } from './LoadMultiSelect';
import { isContainerTransport } from './types';
import type { PostLoadForm } from './usePostLoad';

const contactFields = [
  ['contactEmail', 'showEmail', 'email', Mail],
  ['contactPhone', 'showPhone', 'tel', Phone],
  ['contactFax', 'showFax', 'tel', Printer],
  ['contactMobile', 'showMobile', 'tel', Smartphone],
] as const;

export function ContactStep({ form }: { form: PostLoadForm }) {
  const { draft, setField, u, fieldLabel, fieldTitle, fieldExample, fieldChoices, invalidFields, invalidClass } = form;
  const placeholder = u('postLoadModal.pleaseSelect', '');
  const contacts =
    draft.contactName && !CONTACT_OPTIONS.includes(draft.contactName) ? [draft.contactName, ...CONTACT_OPTIONS] : CONTACT_OPTIONS;

  return (
    <div className="grid items-stretch gap-3 lg:grid-cols-2">
      <SectionCard
        fill
        icon={Coins}
        title={u('postLoadModal.paymentTitle', '')}
        subtitle={formSubtitle(form.lang, 'payment')}
      >
        <div className="flex flex-1 flex-col gap-3">
        <div className="grid items-end gap-3 sm:grid-cols-2">
          {isContainerTransport(draft.transportType) ? (
            <div>
              <Label>{u('postLoadModal.seaPaymentTerms', '')}</Label>
              <SelectField
                icon={Coins}
                value={draft.seaPaymentTerms}
                aria-label={u('postLoadModal.seaPaymentTerms', '')}
                onChange={(event) => setField('seaPaymentTerms', event.target.value)}
              >
                <option value="">{placeholder}</option>
                {SEA_PAYMENT_TERMS_OPTIONS.map((value) => (
                  <option key={value} value={value}>
                    {u(`postLoadModal.seaPaymentTerms.${value}`, value)}
                  </option>
                ))}
              </SelectField>
            </div>
          ) : (
            <div>
              {fieldLabel('paymentDeferred')}
              <SelectField
                icon={Clock3}
                value={String(draft.paymentDeferred)}
                aria-label={fieldTitle('paymentDeferred')}
                onChange={(event) => setField('paymentDeferred', event.target.value === 'true')}
              >
                <option value="false">{u('common.no', '')}</option>
                <option value="true">{u('common.yes', '')}</option>
              </SelectField>
            </div>
          )}
          <div>
            {fieldLabel('incoterm')}
            <IconSelect
              searchable
              searchPlaceholder={u('common.search', 'Search')}
              icon={Handshake}
              value={draft.incoterm}
              ariaLabel={fieldTitle('incoterm')}
              placeholder={placeholder}
              onChange={(value) => setField('incoterm', value)}
              options={['', ...INCOTERM_OPTIONS].map((value) => ({ value, label: value || placeholder, icon: Handshake }))}
            />
          </div>
          {!isContainerTransport(draft.transportType) && draft.paymentDeferred && (
            <div>
              <Label>{u('postLoadModal.paymentDueDays', '')}</Label>
              <TextField
                icon={Clock3}
                type="number"
                min="1"
                value={draft.paymentDueDays}
                invalid={invalidFields.has('paymentDueDays')}
                onChange={(event) => setField('paymentDueDays', event.target.value)}
              />
            </div>
          )}
          {draft.transportType === 'warehouse' && (
            <div className="sm:col-span-2">
              <Label>{u('postLoadModal.warehouseRateUnit', '')}</Label>
              <SelectField
                aria-label={u('postLoadModal.warehouseRateUnit', '')}
                value={draft.warehouseRateUnit}
                onChange={(event) => setField('warehouseRateUnit', event.target.value)}
              >
                {WAREHOUSE_RATE_UNIT_OPTIONS.map((value) => (
                  <option key={value} value={value}>
                    {u(`postLoadModal.rateUnit.${value}`, value)}
                  </option>
                ))}
              </SelectField>
            </div>
          )}
          <div className="sm:col-span-2">
            <Label>{u('postLoadModal.priceTerms', '')}</Label>
            <SelectField
              icon={Handshake}
              aria-label={u('postLoadModal.priceTerms', '')}
              value={String(draft.receivePriceProposals)}
              onChange={(event) => setField('receivePriceProposals', event.target.value === 'true')}
            >
              <option value="true">{u('postLoadModal.termsNegotiable', '')}</option>
              <option value="false">{u('postLoadModal.termsFixed', '')}</option>
            </SelectField>
          </div>
          <div>
            {fieldLabel('budget', draft.receivePriceProposals ? undefined : 'postLoadModal.termsFixed')}
            <TextField
              icon={Banknote}
              type="number"
              min="0"
              step="0.01"
              value={draft.budget}
              invalid={invalidFields.has('budget')}
              onChange={(event) => setField('budget', event.target.value)}
              placeholder={fieldExample('budget')}
            />
          </div>
          <div>
            {fieldLabel('freightCurrency')}
            <SelectField
              icon={Coins}
              aria-label={fieldTitle('freightCurrency')}
              value={draft.freightCurrency}
              invalid={invalidFields.has('freightCurrency')}
              onChange={(event) => setField('freightCurrency', event.target.value)}
            >
              {fieldChoices('freightCurrency').map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </SelectField>
          </div>
          <div className="sm:col-span-2">
            <Label>{u('postLoadModal.externalComments', '')}</Label>
            <TextField
              value={draft.externalComments}
              onChange={(event) => setField('externalComments', event.target.value)}
              placeholder={u('postLoadModal.externalCommentsPlaceholder', '')}
            />
          </div>
        </div>
        <div className="flex flex-1 flex-col">
          {fieldLabel('notes')}
          <div className={'flex flex-1 flex-col ' + invalidClass('notes')}>
            <Textarea
              className="h-full min-h-[7rem] flex-1 rounded-lg bg-white text-[13px]"
              value={draft.notes}
              onChange={(event) => setField('notes', event.target.value)}
              placeholder={u('postLoadModal.notesPlaceholder', '')}
            />
          </div>
        </div>
        </div>
      </SectionCard>
      <div className="min-w-0 space-y-3">
        <SectionCard
          icon={UserRound}
          title={u('postLoadModal.contactTitle', '')}
          subtitle={formSubtitle(form.lang, 'contact')}
        >
          <div className="grid items-end gap-3 sm:grid-cols-2">
            <div>
              {fieldLabel('contactName')}
              <SelectField
                icon={UserRound}
                aria-label={fieldTitle('contactName')}
                value={draft.contactName}
                onChange={(event) => setField('contactName', event.target.value)}
              >
                <option value="">{placeholder}</option>
                {contacts.map((value) => (
                  <option key={value} value={value}>
                    {u(value, value)}
                  </option>
                ))}
              </SelectField>
            </div>
            <div>
              <Label>{u('postLoadModal.showInOffer', '')}</Label>
              <LoadMultiSelect
                icon={Eye}
                label={u('postLoadModal.showInOffer', '')}
                placeholder={placeholder}
                searchLabel={u('common.search', 'Search')}
                options={contactFields.map(([key, id, , icon]) => ({ id, label: u('postLoadModal.' + key, ''), icon }))}
                selected={contactFields.filter(([, id]) => draft[id]).map(([, id]) => id)}
                onToggle={(id) => setField(id, !draft[id])}
              />
            </div>
            {contactFields.map(([key, , type, icon]) => (
              <div key={key}>
                {key === 'contactEmail' || key === 'contactPhone' ? fieldLabel(key) : <Label>{u('postLoadModal.' + key, '')}</Label>}
                <TextField
                  icon={icon}
                  type={type}
                  value={draft[key]}
                  aria-invalid={invalidFields.has(key)}
                  invalid={invalidFields.has(key)}
                  onChange={(event) => setField(key, event.target.value)}
                  placeholder={fieldExample(key)}
                />
              </div>
            ))}
            <div className="sm:col-span-2">
              <Label>{u('postLoadModal.internalComments', '')}</Label>
              <TextField
                value={draft.internalComments}
                onChange={(event) => setField('internalComments', event.target.value)}
                placeholder={u('postLoadModal.internalCommentsPlaceholder', '')}
              />
            </div>
          </div>
        </SectionCard>
        <SectionCard
          icon={Building2}
          title={u('postLoadModal.supplierContact', '')}
          subtitle={formSubtitle(form.lang, 'supplier')}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ['supplierName', fieldTitle('supplierName'), 'text', UserRound, true],
                ['supplierEmail', u('postLoadModal.contactEmail', ''), 'email', Mail, true],
                ['supplierPhone', u('postLoadModal.contactPhone', ''), 'tel', Phone, true],
                ['supplierMobile', u('postLoadModal.contactMobile', ''), 'tel', Smartphone, false],
                ['supplierFax', u('postLoadModal.contactFax', ''), 'tel', Printer, false],
              ] as const
            ).map(([key, label, type, icon, required]) => (
              <label key={key} className={key === 'supplierName' ? 'sm:col-span-2' : ''}>
                <Label required={required}>{label}</Label>
                <TextField
                  icon={icon}
                  type={type}
                  required={required}
                  maxLength={type === 'tel' ? 50 : 255}
                  value={draft[key] || ''}
                  aria-invalid={invalidFields.has(key)}
                  invalid={invalidFields.has(key)}
                  onChange={(event) => setField(key, event.target.value)}
                />
              </label>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
