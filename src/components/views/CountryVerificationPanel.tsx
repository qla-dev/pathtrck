import { useId, useState } from 'react';
import { BriefcaseBusiness, Globe2, History, Link2, Loader2, Route, Send, ShieldCheck } from 'lucide-react';
import { ui } from '../../i18n';
import { Label, SelectField, TextField } from '../modals/AddWarehouseModal/fields';
import { Button, CancelButton } from '../ui/Button';
import { Card } from '../ui/Card';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { ReviewLayout } from '../ui/ReviewLayout';
import { CompanyVerificationSummary } from '../verification/CompanyVerificationSummary';
import { VerificationConditions } from '../verification/VerificationConditions';
import { VerificationDocument } from '../verification/VerificationDocument';
import { VerificationHistory } from '../verification/VerificationHistory';
import { useCompanyVerification, type CompanyVerificationProps } from '../verification/useCompanyVerification';

function CountryVerificationPanel({ onClose, ...props }: CompanyVerificationProps & { onClose: () => void }) {
  const model = useCompanyVerification(props);
  const {
    t, profile, scope, select, roles, latest, kinds, titleKey, error, busy, retry, key, history,
    draft, change, discard, required, satisfied, readOnly, registry, documents,
    submit, overLimit, canSubmit, toggle, add,
  } = model;
  const formId = useId();
  const [showHistory, setShowHistory] = useState(false);
  const countries = profile?.rules.countries ?? {};
  const regionName = new Intl.DisplayNames([props.lang], { type: 'region' });
  const countryName = (code: string) => {
    const name = countries[code]?.name;
    if (name && (props.lang === 'bs' || props.lang === 'hr')) return name;
    return /^[A-Za-z]{2}$/.test(code) ? regionName.of(code.toUpperCase()) || name || code : name || code;
  };
  const editableScope = profile?.can_manage && !!scope.country_code;

  return (
    <Dialog fullscreen scrollBody icon={ShieldCheck} onClose={onClose} closeLabel={t('close')} closeDisabled={busy}
      title={t('company')} subtitle={t('companyHint')}
      footer={<>
        <Button type="button" variant="outline" disabled={busy} onClick={onClose} className="mr-auto h-10">{t('close')}</Button>
        {editableScope && (readOnly ? (
          <Button type="button" disabled={busy} onClick={() => change({})} className="h-10">{t('supplement')}</Button>
        ) : (
          <>
            {latest && <CancelButton disabled={busy} onClick={discard}>{t('cancel')}</CancelButton>}
            <Button type="submit" form={formId} className="h-10 gap-1.5" disabled={!canSubmit}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}{t('submit')}
            </Button>
          </>
        ))}
      </>}>
      {!profile ? (error ? (
        <div className="space-y-3 p-5 sm:p-8">
          <Notice static tone="bad">{error}</Notice>
          <Button variant="outline" size="sm" onClick={retry}>{t('error')}</Button>
        </div>
      ) : <Loader2 className="mx-auto my-10 size-5 animate-spin text-primary" />) : (
        <ReviewLayout summary={<CompanyVerificationSummary model={model} details={props.companyDetails} countryName={countryName} />}>
          <form id={formId} key={key} className="space-y-5" onSubmit={event => { event.preventDefault(); void submit(); }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">{ui(props.lang, 'register.reviewStep', 'Review')}</h2>
              {history.length > 0 && (
                <Button type="button" variant="outline" size="sm" className="gap-1.5" disabled={busy} onClick={() => setShowHistory(true)}>
                  <History className="size-4" />{t('history')}
                </Button>
              )}
            </div>
            {error && !showHistory && <Notice static tone="bad">{error}</Notice>}
            {latest?.reason && <Notice static>{latest.reason}</Notice>}
            <Card className="shadow-none" title={t('scope')} contentClassName="grid gap-3 p-4 sm:grid-cols-2">
              <div>
                <Label>{t('role')}</Label>
                <SelectField icon={BriefcaseBusiness} aria-label={t('role')} disabled={busy} value={scope.capability}
                  onChange={e => select({ capability: e.target.value as typeof scope.capability })}>
                  {roles.map(role => <option value={role} key={role}>{t(role)}</option>)}
                </SelectField>
              </div>
              <div>
                <Label>{t('country')}</Label>
                <SelectField icon={Globe2} aria-label={t('country')} disabled={busy} value={scope.country_code}
                  onChange={e => select({ country_code: e.target.value })}>
                  {!scope.country_code && <option value="">{t('country')}</option>}
                  {Object.keys(countries).map(code => <option value={code} key={code}>{countryName(code)}</option>)}
                </SelectField>
              </div>
              <div>
                <Label>{t('activity')}</Label>
                <SelectField icon={Route} aria-label={t('activity')} disabled={busy} value={scope.activity}
                  onChange={e => select({ activity: e.target.value as typeof scope.activity })}>
                  {profile.rules.activities.map(item => <option value={item} key={item}>{t(item)}</option>)}
                </SelectField>
              </div>
              {editableScope && (!readOnly || latest?.expires_at) && (
                <label>
                  <Label>{t('expires')}</Label>
                  <TextField type="date" disabled={busy || readOnly} value={readOnly ? latest?.expires_at || '' : draft.expires}
                    onChange={e => change({ expires: e.target.value })} />
                </label>
              )}
            </Card>
            {!profile.can_manage ? <Notice static>{t('readOnly')}</Notice> : !scope.country_code ? <Notice static>{t('countryMissing')}</Notice> : (
              <div className="grid gap-3 sm:grid-cols-2">
                {!readOnly && <VerificationConditions title={t('applies')} hint={t('appliesHint')} disabled={busy}
                  items={kinds.filter(kind => kind !== 'registration').map(kind => ({
                    title: t(titleKey(kind)), checked: required(kind), toggle: () => toggle(kind),
                  }))} />}
                {kinds.filter(kind => !readOnly || satisfied(kind)).map(kind => (
                  <VerificationDocument key={kind} lang={props.lang} label={t(titleKey(kind))} hint={t(`${titleKey(kind)}Hint`)}
                    required={required(kind)} satisfied={satisfied(kind)} files={documents(kind)}
                    disabled={busy} readOnly={readOnly} reference={draft.references[kind] || ''}
                    showReference={!satisfied(kind) || Boolean(draft.files[kind]?.length)}
                    onReference={value => change({ references: { ...draft.references, [kind]: value } })}
                    onAdd={files => add(kind, files)}>
                    {kind === 'registration' && (readOnly ? registry && (
                      <a href={registry} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-primary underline">
                        {t('registry')}
                      </a>
                    ) : (
                      <TextField type="url" icon={Link2} aria-label={t('registry')} placeholder={t('registry')}
                        disabled={busy} value={draft.registry} maxLength={2000} invalid={Boolean(draft.registry && !registry)}
                        onChange={e => change({ registry: e.target.value })} />
                    ))}
                  </VerificationDocument>
                ))}
              </div>
            )}
            {overLimit && <Notice static tone="bad">{t('limit')}</Notice>}
          </form>
        </ReviewLayout>
      )}
      {showHistory && <VerificationHistory model={model} close={() => setShowHistory(false)} />}
    </Dialog>
  );
}

/** Company verification, always presented in its own modal (no in-page tab). */
export function CompanyVerificationModal({ open, onClose, ...props }: CompanyVerificationProps & {
  open: boolean; onClose: () => void;
}) {
  return open ? <CountryVerificationPanel {...props} onClose={onClose} /> : null;
}
