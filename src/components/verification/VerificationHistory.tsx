import { formSubtitle } from '../../lib/formSubtitles';
import { useState } from 'react';
import { formatDate } from '../../lib/dates';
import { Download, History, ShieldCheck } from 'lucide-react';
import { Label, SectionCard, SelectField, TextField } from '../modals/AddWarehouseModal/fields';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { StatusBadge } from '../ui/StatusBadge';
import { publicLink, type CompanyVerification } from './useCompanyVerification';

type Submission = CompanyVerification['history'][number];
type State = Submission['status'];
const transitions: Partial<Record<State, State[]>> = {
  submitted: ['in_review', 'supplement_requested', 'rejected'],
  in_review: ['supplement_requested', 'verified', 'rejected'],
  supplement_requested: ['in_review', 'rejected'],
  verified: ['suspended'],
  suspended: ['in_review'],
};

function Decision({ row, model, close }: { row: Submission; model: CompanyVerification; close: () => void }) {
  const { t, busy, admin, userId, review } = model;
  const choices = transitions[row.status] || [];
  const [status, setStatus] = useState(choices[0]);
  const [method, setMethod] = useState('registry');
  const [reason, setReason] = useState('');
  if (!admin || Number(row.submitted_by) === userId || !choices.length) return null;
  return (
    <form className="mt-3 grid gap-2 sm:grid-cols-2" onSubmit={event => {
      event.preventDefault();
      void review(row, { status, reason, verification_method: method }, close);
    }}>
      <div>
        <Label>{t('decision')}</Label>
        <SelectField aria-label={t('decision')} value={status} onChange={e => setStatus(e.target.value as State)}>
          {choices.map(choice => <option value={choice} key={choice}>{t(choice)}</option>)}
        </SelectField>
      </div>
      <div>
        <Label>{t('method')}</Label>
        <SelectField aria-label={t('method')} value={method} onChange={e => setMethod(e.target.value)}>
          <option value="registry">{t('register')}</option>
          <option value="manual_document">{t('manual_document')}</option>
          <option value="combined">{t('combined')}</option>
        </SelectField>
      </div>
      <TextField aria-label={t('reason')} placeholder={t('reason')} value={reason}
        maxLength={2000} required onChange={e => setReason(e.target.value)} />
      <Button type="submit" disabled={busy || !reason.trim()}>{t('save')}</Button>
    </form>
  );
}

export function VerificationHistory({ model, close }: { model: CompanyVerification; close: () => void }) {
  const { history, t, busy, error, download } = model;
  return (
    <Dialog subtitle={formSubtitle(model.lang, 'verification')} title={t('history')} icon={History} fullscreen={false} size="lg"
      closeLabel={t('close')} closeDisabled={busy} onClose={close}>
      <div className="space-y-3">
        {error && <Notice tone="bad">{error}</Notice>}
        {history.map(row => (
          <SectionCard key={row.id} icon={ShieldCheck} title={t(row.capability) + ' · ' + row.country_code}
            subtitle={'#' + row.id + ' · ' + t(row.activity) + (row.expires_at ? ' · ' + t('expires') + ' ' + formatDate(row.expires_at, model.lang) : '')}
            action={<StatusBadge tone="info">{t(row.effective_status)}</StatusBadge>}>
            {row.reason && <p className="mb-2 break-words text-sm">{row.reason}</p>}
            {publicLink(row.registry_reference) && (
              <a className="text-sm text-primary underline" href={publicLink(row.registry_reference)}
                target="_blank" rel="noopener noreferrer">{t('registry')}</a>
            )}
            <div className="flex flex-wrap gap-2">
              {row.document_ids.map(id => (
                <Button key={id} type="button" variant="outline" size="sm" disabled={busy}
                  className="max-w-full gap-1.5" onClick={() => void download(id)}>
                  <Download className="size-4 shrink-0 text-primary" />
                  <span className="truncate">{row.documents.find(file => file.id === id)?.name || '#' + id}</span>
                </Button>
              ))}
            </div>
            <Decision model={model} row={row} close={close} />
          </SectionCard>
        ))}
      </div>
    </Dialog>
  );
}
