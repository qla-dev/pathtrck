import { useId, useState } from 'react';
import {
  BadgeCheck, BriefcaseBusiness, FileCheck2, FileSignature, FileText, Globe2, History, Landmark,
  Link2, Loader2, ReceiptText, Route, ShieldCheck, Ship, Truck, Warehouse,
} from 'lucide-react';
import { ui } from '../../i18n';
import { datePlaceholder, formatDate } from '../../lib/dates';
import { Label, SelectField, TextField } from '../modals/AddWarehouseModal/fields';
import { Button, CancelButton } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { DialogStepper } from '../ui/DialogStepper';
import { Notice } from '../ui/Notice';
import { CompanyVerificationSummary } from '../verification/CompanyVerificationSummary';
import { VerificationConditions } from '../verification/VerificationConditions';
import { VerificationDocument } from '../verification/VerificationDocument';
import { VerificationHistory } from '../verification/VerificationHistory';
import { VerificationProgress } from '../verification/VerificationProgress';
import { useCompanyVerification, type CompanyVerificationProps } from '../verification/useCompanyVerification';
import { WorkforceDateField } from './workforce/WorkforceDateField';

const conditionIcons = {
  mandate: FileSignature, vat: ReceiptText, customs_id: Landmark, carrier_licence: BadgeCheck,
  vehicle_copy: Truck, liability: ShieldCheck, forwarding_order: FileText, warehouse_use: Warehouse,
  customs_warehouse: Landmark, customs_permit: FileCheck2, customs_mandate: FileSignature,
  agency: BriefcaseBusiness, maritime: Ship,
};

function CountryVerificationPanel({ onClose, ...props }: CompanyVerificationProps & { onClose: () => void }) {
  const model = useCompanyVerification(props);
  const {
    t, profile, scope, select, roles, latest, kinds, titleKey, error, busy, retry, key, history,
    draft, change, count, total, required, satisfied, readOnly, registry, documents,
    submit, overLimit, canSubmit, toggle, add,
  } = model;
  const formId = useId();
  const [step, setStep] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
  const steps = [t('detailsStep'), t('documentsStep'), t('reviewStep')];
  const countries = profile?.rules.countries ?? {};
  const regionName = new Intl.DisplayNames([props.lang], { type: 'region' });
  const countryName = (code: string) => {
    const name = countries[code]?.name;
    if (name && (props.lang === 'bs' || props.lang === 'hr')) return name;
    return /^[A-Za-z]{2}$/.test(code) ? regionName.of(code.toUpperCase()) || name || code : name || code;
  };
  const editableScope = Boolean(profile?.can_manage && scope.country_code);
  const expires = readOnly ? latest?.expires_at || '' : draft.expires;
  const viewDocuments = readOnly || step === 2;
  const subtitle = [steps[step], (step + 1) + ' / ' + steps.length].join(' · ');

  return (
    <Dialog fullscreen={false} size="lg" scrollBody bodyKey={step} icon={ShieldCheck}
      onClose={onClose} closeLabel={t('close')} closeDisabled={busy} title={t('company')} subtitle={subtitle}
      headerAction={<DialogStepper steps={steps} current={step} label={t('company')} />}
      footer={<>
        <div className="mr-auto flex flex-wrap items-center gap-2">
          <CancelButton variant="secondary" disabled={busy} onClick={onClose}>{t('cancel')}</CancelButton>
          {history.length > 0 && (
            <Button type="button" variant="outline" disabled={busy} onClick={() => setShowHistory(true)}>
              <History className="size-4" />{t('history')}
            </Button>
          )}
        </div>
        {step > 0 && <Button type="button" variant="outline" disabled={busy} onClick={() => setStep(step - 1)}>
          {ui(props.lang, 'common.back', 'Back')}
        </Button>}
        {step < 2 ? (
          <Button type="button" disabled={busy || !editableScope || (step === 1 && !readOnly && !canSubmit)}
            onClick={() => setStep(step + 1)}>{ui(props.lang, 'common.continue', 'Continue')}</Button>
        ) : readOnly ? (
          <Button type="button" disabled={busy || !editableScope} onClick={() => { change({}); setStep(0); }}>{t('supplement')}</Button>
        ) : (
          <Button type="submit" form={formId} disabled={!canSubmit}>
            {busy && <Loader2 className="size-4 animate-spin" />}{t('submit')}
          </Button>
        )}
      </>}>
      {!profile ? (error ? (
        <div className="space-y-3">
          <Notice static tone="bad">{error}</Notice>
          <Button variant="outline" size="sm" onClick={retry}>{t('error')}</Button>
        </div>
      ) : <Loader2 className="mx-auto my-10 size-5 animate-spin text-primary" />) : (
        <form id={formId} key={key} className="space-y-3" onSubmit={event => {
          event.preventDefault();
          if (step === 2) void submit();
        }}>
          {error && !showHistory && <Notice static tone="bad">{error}</Notice>}
          {latest?.reason && <Notice static>{latest.reason}</Notice>}
          {step === 0 ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>{t('role')}</Label>
                  <SelectField icon={BriefcaseBusiness} aria-label={t('role')} disabled={busy} value={scope.capability}
                    onChange={event => select({ capability: event.target.value as typeof scope.capability })}>
                    {roles.map(role => <option value={role} key={role}>{t(role)}</option>)}
                  </SelectField>
                </div>
                <div>
                  <Label>{t('country')}</Label>
                  <SelectField icon={Globe2} aria-label={t('country')} disabled={busy} value={scope.country_code}
                    onChange={event => select({ country_code: event.target.value })}>
                    {!scope.country_code && <option value="">{t('country')}</option>}
                    {Object.keys(countries).map(code => <option value={code} key={code}>{countryName(code)}</option>)}
                  </SelectField>
                </div>
                <div>
                  <Label>{t('activity')}</Label>
                  <SelectField icon={Route} aria-label={t('activity')} disabled={busy} value={scope.activity}
                    onChange={event => select({ activity: event.target.value as typeof scope.activity })}>
                    {profile.rules.activities.map(item => <option value={item} key={item}>{t(item)}</option>)}
                  </SelectField>
                </div>
                {editableScope && (!readOnly || expires) && (
                  <WorkforceDateField label={t('expires')} lang={props.lang} placeholder={datePlaceholder(props.lang)}
                    value={expires} disabled={busy || readOnly} clearLabel={t('clearDate')}
                    onChange={expires => change({ expires })} />
                )}
              </div>
              {editableScope && !readOnly && (
                <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                  <VerificationConditions title={t('applies')} hint={t('appliesHint')} disabled={busy}
                    items={kinds.filter(kind => kind !== 'registration').map(kind => ({
                      icon: conditionIcons[kind] ?? FileText, title: t(titleKey(kind)),
                      description: t(`${titleKey(kind)}Hint`), checked: required(kind), toggle: () => toggle(kind),
                    }))} />
                </div>
              )}
              <CompanyVerificationSummary model={model} details={props.companyDetails} countryName={countryName} />
              {!profile.can_manage && <Notice static>{t('readOnly')}</Notice>}
              {profile.can_manage && !scope.country_code && <Notice static>{t('countryMissing')}</Notice>}
            </>
          ) : (
            <>
              {step === 2 && <p className="text-sm font-semibold">
                {[t(scope.capability), countryName(scope.country_code), t(scope.activity), expires && formatDate(expires, props.lang)].filter(Boolean).join(' · ')}
              </p>}
              <VerificationProgress title={t('progress')} count={count} total={total} caption={t('required')}
                hint={readOnly && latest ? t(latest.effective_status) : t(count === total ? 'ready' : 'missing')} />
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {kinds.filter(kind => !viewDocuments || required(kind) || satisfied(kind)).map(kind => (
                  <VerificationDocument key={kind} lang={props.lang} label={t(titleKey(kind))} hint={t(`${titleKey(kind)}Hint`)}
                    required={required(kind)} satisfied={satisfied(kind)} files={documents(kind)}
                    disabled={busy} readOnly={viewDocuments} reference={draft.references[kind] || ''}
                    onReference={value => change({ references: { ...draft.references, [kind]: value } })}
                    onAdd={files => add(kind, files)}>
                    {kind === 'registration' && (viewDocuments ? registry && (
                      <a href={registry} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-primary underline">
                        {t('registry')}
                      </a>
                    ) : (
                      <label className="block">
                        <Label>{t('registry')}</Label>
                        <TextField type="url" icon={Link2} disabled={busy} value={draft.registry} maxLength={2000}
                          invalid={Boolean(draft.registry && !registry)} onChange={event => change({ registry: event.target.value })} />
                      </label>
                    ))}
                  </VerificationDocument>
                ))}
              </div>
              {overLimit && <Notice static tone="bad">{t('limit')}</Notice>}
            </>
          )}
        </form>
      )}
      {showHistory && <VerificationHistory model={model} close={() => setShowHistory(false)} />}
    </Dialog>
  );
}

export function CompanyVerificationModal({ open, onClose, ...props }: CompanyVerificationProps & {
  open: boolean; onClose: () => void;
}) {
  return open ? <CountryVerificationPanel {...props} onClose={onClose} /> : null;
}
