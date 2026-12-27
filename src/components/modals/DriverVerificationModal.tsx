import { useState } from 'react';
import { AlertTriangle, FileText, Loader2, ShieldCheck } from 'lucide-react';
import { formSubtitle } from '../../lib/formSubtitles';
import type { Language } from '../../types';
import { ui } from '../../i18n';
import { Button, CancelButton } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { DialogStepper } from '../ui/DialogStepper';
import { Notice } from '../ui/Notice';
import { VerificationConditions } from '../verification/VerificationConditions';
import { VerificationDocument } from '../verification/VerificationDocument';
import { VerificationProgress } from '../verification/VerificationProgress';
import { SLOTS, useDriverDocuments } from '../verification/useDriverDocuments';
import { verificationCopy } from '../verification/copy';

export type { DriverDocumentType } from '../verification/useDriverDocuments';

type Props = { lang: Language; userId: number; onChanged?: () => void; onClose: () => void };

function DriverVerificationPanel({ lang, userId, onChanged, onClose }: Props) {
  const docs = useDriverDocuments(lang, userId, onChanged);
  const [step, setStep] = useState(0);
  const u = (key: string, fallback: string) => ui(lang, 'driverVerification.' + key, fallback);
  const t = verificationCopy(lang);
  const steps = [t('detailsStep'), t('documentsStep'), t('reviewStep')];
  const title = u('title', 'Driver verification');
  const hint = docs.count === docs.total
    ? u('completeHint', 'Every required document is on file.')
    : u('incompleteHint', 'Documents marked with * are required before you can be verified.');
  const review = step === 2;

  return (
    <Dialog fullscreen={false} size="lg" scrollBody bodyKey={step} icon={ShieldCheck}
      onClose={onClose} closeDisabled={docs.busy} closeLabel={t('close')}
      title={title} subtitle={[steps[step], (step + 1) + ' / ' + steps.length].join(' · ')}
      headerAction={<DialogStepper steps={steps} current={step} label={title} />}
      footer={<>
        <Button type="button" variant="secondary" disabled={docs.busy} onClick={onClose} className="mr-auto">{t('close')}</Button>
        {step > 0 && <Button type="button" variant="outline" disabled={docs.busy} onClick={() => setStep(step - 1)}>
          {ui(lang, 'common.back', 'Back')}
        </Button>}
        <Button type="button" disabled={docs.busy || docs.loading} onClick={review ? onClose : () => setStep(step + 1)}>
          {review ? ui(lang, 'common.done', 'Done') : ui(lang, 'common.continue', 'Continue')}
        </Button>
      </>}>
      {docs.loading ? <Loader2 className="mx-auto my-10 size-5 animate-spin text-primary" /> : (
        <div className="space-y-3">
          {docs.error && <Notice static tone="bad">{docs.error}</Notice>}
          {step === 0 ? (
            <VerificationConditions
              title={u('appliesToMe', 'What applies to me')}
              hint={u('appliesToMeHint', 'Select the relevant certificates.')}
              disabled={docs.busy}
              items={[
                { icon: FileText, title: u('attestation', 'Driver Attestation'), checked: docs.attestation,
                  description: u('attestationToggle', 'I am a non-EU driver for an EU operator'),
                  toggle: () => docs.setAttestation(!docs.attestation) },
                { icon: AlertTriangle, title: u('adr', 'ADR certificate'), checked: docs.adr,
                  description: u('adrToggle', 'I carry dangerous goods'), toggle: () => docs.setAdr(!docs.adr) },
              ]}
            />
          ) : (
            <>
              <VerificationProgress count={docs.count} total={docs.total} hint={hint}
                title={u('progress', 'Verification progress')} caption={u('required', 'required')} />
              <div className="grid gap-3 sm:grid-cols-2">
                {SLOTS.filter(slot => !review || docs.required(slot) || docs.documents(slot.type).length).map(slot => (
                  <VerificationDocument key={slot.type} lang={lang} label={ui(lang, slot.labelKey, slot.label)}
                    hint={ui(lang, slot.hintKey, slot.hint)} required={docs.required(slot)} readOnly={review}
                    busy={docs.uploading === slot.type} disabled={Boolean(docs.uploading || docs.removing)}
                    saving={docs.saving === slot.type} files={docs.documents(slot.type)} reference={docs.references[slot.type] || ''}
                    onReference={value => docs.setReferences(current => ({ ...current, [slot.type]: value }))}
                    onBlur={() => void docs.saveNumber(slot.type)} onAdd={files => void docs.add(slot.type, files)} />
                ))}
              </div>
            </>
          )}
        </div>
      )}
      {docs.pendingRemoval && (
        <Dialog subtitle={formSubtitle(lang, 'removeFile')} fullscreen={false} size="sm" title={u('removeTitle', 'Remove this document?')}
          closeLabel={t('close')} onClose={() => docs.setPendingRemoval(null)} closeDisabled={docs.removing}
          footer={<>
            <CancelButton disabled={docs.removing} onClick={() => docs.setPendingRemoval(null)}>{t('cancel')}</CancelButton>
            <Button disabled={docs.removing} onClick={() => void docs.remove()}>{u('remove', 'Remove')}</Button>
          </>}>
          <p className="break-all text-sm">{String(docs.pendingRemoval.name)}</p>
        </Dialog>
      )}
    </Dialog>
  );
}

export function DriverVerificationModal({ open, userId, ...props }: Omit<Props, 'userId'> & {
  open: boolean; userId: number | null;
}) {
  return open && userId ? <DriverVerificationPanel key={userId} userId={userId} {...props} /> : null;
}
