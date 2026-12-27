import { useState } from 'react';
import { BriefcaseBusiness, Globe2, History, Link2, Loader2, Route, Send, ShieldCheck } from 'lucide-react';
import { ui } from '../../i18n';
import { Label, SelectField, TextField } from '../modals/AddWarehouseModal/fields';
import { Button, CancelButton } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { StatusBadge } from '../ui/StatusBadge';
import { VerificationConditions } from '../verification/VerificationConditions';
import { VerificationDocument } from '../verification/VerificationDocument';
import { VerificationHistory } from '../verification/VerificationHistory';
import { VerificationProgress } from '../verification/VerificationProgress';
import { verificationCopy } from '../verification/copy';
import { useCompanyVerification, type CompanyVerificationProps } from '../verification/useCompanyVerification';

export function CountryVerificationPanel(props: CompanyVerificationProps) {
  const model = useCompanyVerification(props);
  const {
    t, profile, scope, select, roles, latest, kinds, titleKey, error, busy, retry, key, history,
    draft, change, discard, count, total, required, satisfied, readOnly, registry, documents,
    submit, overLimit, canSubmit, toggle, add,
  } = model;
  const [showHistory, setShowHistory] = useState(false);
  if (!profile) return error ? (
    <><Notice tone="bad">{error}</Notice> <Button variant="outline" size="sm" onClick={retry}>{t('error')}</Button></>
  ) : <Loader2 className="mx-auto my-10 size-5 animate-spin text-primary" />;

  const { countries, activities } = profile.rules;
  const regionName = new Intl.DisplayNames([props.lang], { type: 'region' });
  const countryName = (code: string) => props.lang === 'bs' || props.lang === 'hr'
    ? countries[code].name : regionName.of(code) || countries[code].name;
  const hint = readOnly && latest ? t(latest.effective_status) : t(count === total ? 'ready' : 'missing');
  return (
    <section className="@container space-y-3" aria-label={t('company')}>
      <div className="flex flex-wrap items-center gap-2">
        <ShieldCheck className="size-5 text-primary" />
        <h2 className="min-w-0 flex-1 break-words text-base font-bold">{profile.company.name}</h2>
        {latest && <StatusBadge tone="info">{t(latest.effective_status)}</StatusBadge>}
        {history.length > 0 && (
          <Button variant="outline" size="sm" className="gap-1.5" disabled={busy} onClick={() => setShowHistory(true)}>
            <History className="size-4" />{t('history')}
          </Button>
        )}
      </div>
      <div className="grid gap-3 @min-[39rem]:grid-cols-3">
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
            {activities.map(item => <option value={item} key={item}>{t(item)}</option>)}
          </SelectField>
        </div>
      </div>
      {error && !showHistory && <Notice tone="bad">{error}</Notice>}
      {latest?.reason && <Notice>{latest.reason}</Notice>}
      {!profile.can_manage ? <Notice>{t('readOnly')}</Notice> : !scope.country_code ? <Notice>{t('countryMissing')}</Notice> : (
        <form key={key} className="space-y-3" onSubmit={event => { event.preventDefault(); void submit(); }}>
          <VerificationProgress title={t('progress')} count={count} total={total} caption={t('required')} hint={hint} />
          <div className="grid gap-3 @min-[39rem]:grid-cols-2 @min-[60rem]:grid-cols-3">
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
          {overLimit && <Notice tone="bad">{t('limit')}</Notice>}
          <div className="space-y-2">
            {readOnly ? (
              <div className="flex justify-end">
                <Button type="button" disabled={busy} onClick={() => change({})}>{t('supplement')}</Button>
              </div>
            ) : (
              <>
                <label className="inline-block">
                  <Label>{t('expires')}</Label>
                  <TextField type="date" disabled={busy} value={draft.expires} onChange={e => change({ expires: e.target.value })} />
                </label>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  {latest && <CancelButton disabled={busy} onClick={discard}>{t('cancel')}</CancelButton>}
                  <Button type="submit" className="gap-1.5" disabled={!canSubmit}>
                    {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}{t('submit')}
                  </Button>
                </div>
              </>
            )}
          </div>
        </form>
      )}
      {showHistory && <VerificationHistory model={model} close={() => setShowHistory(false)} />}
    </section>
  );
}

/** Company verification, always presented in its own modal (no in-page tab). */
export function CompanyVerificationModal({ open, onClose, ...props }: CompanyVerificationProps & {
  open: boolean; onClose: () => void;
}) {
  if (!open) return null;
  const t = verificationCopy(props.lang);
  return (
    <Dialog fullscreen icon={ShieldCheck} onClose={onClose} closeLabel={t('close')}
      title={t('company')} subtitle={ui(props.lang, 'companyVerification.subtitle', 'Submit your company documents.')}>
      <CountryVerificationPanel {...props} />
    </Dialog>
  );
}
