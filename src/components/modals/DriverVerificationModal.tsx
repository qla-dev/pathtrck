import { formSubtitle } from '../../lib/formSubtitles';
import { AlertTriangle, FileText, Loader2, ShieldCheck } from 'lucide-react';
import type { Language } from '../../types';
import { ui } from '../../i18n';
import { Button, CancelButton } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { StatusBadge } from '../ui/StatusBadge';
import { VerificationConditions } from '../verification/VerificationConditions';
import { VerificationDocument } from '../verification/VerificationDocument';
import { VerificationProgress } from '../verification/VerificationProgress';
import { SLOTS, useDriverDocuments } from '../verification/useDriverDocuments';
import { verificationCopy } from '../verification/copy';

export type { DriverDocumentType } from '../verification/useDriverDocuments';

type Props = { lang: Language; userId: number; onChanged?: () => void; onClose?: () => void };

export function DriverVerificationPanel({ lang, userId, onChanged, onClose }: Props) {
  const docs = useDriverDocuments(lang, userId, onChanged);
  const u = (key: string, fallback: string) => ui(lang, 'driverVerification.' + key, fallback);
  const t = verificationCopy(lang);
  const hint = docs.count === docs.total
    ? u('completeHint', 'Every required document is on file.')
    : u('incompleteHint', 'Documents marked with * are required before you can be verified.');
  const body = docs.loading ? <Loader2 className="mx-auto my-10 size-5 animate-spin text-primary" /> : (
    <div className="@container space-y-3">
      <VerificationProgress count={docs.count} total={docs.total} hint={hint}
        title={u('progress', 'Verification progress')} caption={u('required', 'required')} />
      {docs.error && <Notice tone="bad">{docs.error}</Notice>}
      <div className="grid gap-3 @min-[39rem]:grid-cols-2 @min-[60rem]:grid-cols-3">
        <VerificationConditions
          title={u('appliesToMe', 'What applies to me')}
          hint={u('appliesToMeHint', 'Select the relevant certificates.')}
          items={[
            { icon: FileText, title: u('attestation', 'Driver Attestation'), checked: docs.attestation,
              description: u('attestationToggle', 'I am a non-EU driver for an EU operator'),
              toggle: () => docs.setAttestation(!docs.attestation) },
            { icon: AlertTriangle, title: u('adr', 'ADR certificate'), checked: docs.adr,
              description: u('adrToggle', 'I carry dangerous goods'), toggle: () => docs.setAdr(!docs.adr) },
          ]}
        />
        {SLOTS.map(slot => (
          <VerificationDocument
            key={slot.type}
            lang={lang}
            label={ui(lang, slot.labelKey, slot.label)}
            hint={ui(lang, slot.hintKey, slot.hint)}
            required={docs.required(slot)}
            busy={docs.uploading === slot.type}
            disabled={Boolean(docs.uploading || docs.removing)}
            saving={docs.saving === slot.type}
            files={docs.documents(slot.type)}
            reference={docs.references[slot.type] || ''}
            onReference={value => docs.setReferences(current => ({ ...current, [slot.type]: value }))}
            onBlur={() => void docs.saveNumber(slot.type)}
            onAdd={files => void docs.add(slot.type, files)}
          />
        ))}
      </div>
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
    </div>
  );
  if (!onClose) return body;
  return (
    <Dialog fullscreen icon={ShieldCheck} onClose={onClose} closeDisabled={docs.busy} closeLabel={t('close')}
      title={u('title', 'Driver verification')}
      subtitle={u('subtitle', 'Upload your driving documents.')}
      footer={<>
        <StatusBadge tone="info">{docs.count} / {docs.total} {u('required', 'required')}</StatusBadge>
        <span className="mr-auto hidden text-xs text-slate-500 sm:block">{hint}</span>
        <Button disabled={docs.busy} onClick={onClose}>{ui(lang, 'common.done', 'Done')}</Button>
      </>}>
      {body}
    </Dialog>
  );
}

export function DriverVerificationModal({ open, userId, ...props }: Omit<Props, 'userId'> & {
  open: boolean; userId: number | null; onClose: () => void;
}) {
  return open && userId ? <DriverVerificationPanel key={userId} userId={userId} {...props} /> : null;
}
