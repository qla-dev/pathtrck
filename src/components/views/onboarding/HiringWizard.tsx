import type { Language } from '../../../types';
import { useState } from 'react';
import { ClipboardList, FileText, Landmark, Truck, UserRound } from 'lucide-react';
import { SectionCard } from '../../modals/AddWarehouseModal/fields';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { HiringFields, hiringFields } from './HiringFields';
import { emptyHire, validate, wizardSteps, type HireDraft, type HireType } from './useOnboarding';
import type { Copy } from '../workforce/shared';

export function hiringSections(t: Copy) {
  return {
    personal: { label: t('personal', 'Personal details'), icon: UserRound },
    contract: { label: t('contract', 'Contract'), icon: ClipboardList },
    bank: { label: t('bank', 'Bank details'), icon: Landmark },
    documents: { label: t('documents', 'Documents'), icon: FileText },
  };
}

export function HiringWizard({ close, create, lang, t }: {
  close: () => void;
  create: (type: HireType, draft: HireDraft) => Promise<boolean>;
  lang: Language;
  t: Copy;
}) {
  const [type, setType] = useState<HireType | null>(null);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<HireDraft>(emptyHire);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const step = wizardSteps[index];
  const sections = hiringSections(t);
  const current = sections[step];
  const last = index === wizardSteps.length - 1;

  const validationMessage = (issue: NonNullable<ReturnType<typeof validate>>) => ({
    personalRequired: t('personalRequired', 'Fill in the required personal details.'),
    birth: t('invalidBirth', 'Enter a date of birth corresponding to an age from 14 to 85.'),
    email: t('invalidEmail', 'Enter a valid email address.'),
    contractRequired: t('contractRequired', 'Choose a contract type and enter a job title and start date.'),
    fixedEnd: t('fixedEnd', 'Fixed-term contracts need an end date.'),
    contractDates: t('contractDates', 'The end date must fall on or after the start date.'),
    iban: t('invalidIban', 'Enter a valid IBAN.'),
    documentRequired: t('documentRequired', 'Provide at least one identity document.'),
    passportRequired: t('passportRequired', 'Enter the passport or ID number, issuing country and expiry, and select its front file.'),
    licenceRequired: t('licenceRequired', 'Enter the licence number, country, categories and dates, and select its front file.'),
    documentDates: t('documentDates', 'Check that the document is current and the issue date is valid.'),
  })[issue];

  return (
    <Dialog title={type ? t('newHire', 'New hiring request') : t('chooseHire', 'Choose a hire type')}
      subtitle={type ? `${current.label} · ${index + 1} / ${wizardSteps.length}` : undefined}
      icon={UserRound} onClose={close} closeDisabled={submitting} closeLabel={t('common.close', 'Close')} fullscreen={false} size={type ? 'lg' : 'sm'}
      footer={<>
        <Button type="button" variant="secondary" disabled={submitting} onClick={close}>{t('common.cancel', 'Cancel')}</Button>
        {type && <Button type="button" variant="outline" disabled={submitting} onClick={() => {
          setError('');
          if (index > 0) setIndex(index - 1);
          else { setType(null); setDraft(emptyHire); }
        }}>{t('common.back', 'Back')}</Button>}
        {type && <Button type="submit" form="hiring-profile" disabled={submitting}>
          {last ? t('submit', 'Submit request') : t('common.continue', 'Continue')}
        </Button>}
      </>}>
      {type ? (
        <form key={step} id="hiring-profile" className="space-y-3" onSubmit={async event => {
          event.preventDefault();
          const issue = validate(step, draft);
          if (issue) { setError(validationMessage(issue)); return; }
          setError('');
          if (last) {
            if (submitting) return;
            setSubmitting(true);
            const ok = await create(type, draft);
            setSubmitting(false);
            if (ok) close();
            else setError(t('common.saveError', 'Unable to save changes.'));
          }
          else setIndex(index + 1);
        }}>
          {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
          {step === 'documents' && <p className="text-sm text-slate-600 dark:text-slate-400">{t('documentNotice', 'Document names are recorded. Files remain on your device.')}</p>}
          <SectionCard subtitle="" title={current.label} icon={current.icon}>
            <HiringFields fields={hiringFields(t, step, type)} draft={draft} lang={lang}
              set={(key, value) => setDraft(currentDraft => ({ ...currentDraft, [key]: value }))} t={t} />
          </SectionCard>
        </form>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <Button type="button" variant="outline" size="lg" className="gap-2 py-6" onClick={() => setType('driver')}>
            <Truck size={20} />{t('driver', 'Driver')}
          </Button>
          <Button type="button" variant="outline" size="lg" className="gap-2 py-6" onClick={() => setType('staff')}>
            <UserRound size={20} />{t('staff', 'Other staff')}
          </Button>
        </div>
      )}
    </Dialog>
  );
}

