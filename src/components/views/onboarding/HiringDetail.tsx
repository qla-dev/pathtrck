import { useState } from 'react';
import { ClipboardList, UserRound } from 'lucide-react';
import { WORLD_COUNTRIES } from '../../../data/countries';
import { HeaderButton } from '../../ui/HeaderButton';
import { Card } from '../../ui/Card';
import { Notice } from '../../ui/Notice';
import { RecordTable } from '../../ui/RecordTable';
import { StatusBadge, type StatusTone } from '../../ui/StatusBadge';
import { Tabs } from '../../ui/Tabs';
import { DetailActions, WorkforceDialog } from '../workforce/components';
import type { Copy } from '../workforce/shared';
import { hiringFields } from './HiringFields';
import { hiringSections } from './HiringWizard';
import { wizardSteps, type HiringRequest, type HireStatus } from './useOnboarding';

export const statusTone: Record<HireStatus, StatusTone> = { review: 'warn', approved: 'ok', rejected: 'bad' };

export function HiringDetail({ row, stages, statusLabel, typeLabel, startDate, close, decide, t }: {
  row: HiringRequest;
  stages: string[];
  statusLabel: string;
  typeLabel: string;
  startDate: string;
  close: () => void;
  decide: (action: 'advance' | 'approve' | 'reject') => Promise<boolean>;
  t: Copy;
}) {
  const [tab, setTab] = useState<'workflow' | 'profile'>('workflow');
  const [decision, setDecision] = useState<'reject' | 'approve' | null>(null);
  const [error, setError] = useState(false);
  const apply = async (action: 'advance' | 'approve' | 'reject') => {
    setError(false);
    const ok = await decide(action);
    if (!ok) setError(true);
    return ok;
  };
  const sections = hiringSections(t);

  return (
    <div className="space-y-3">
      {error && <Notice tone="bad">{t('common.saveError', 'Unable to save changes.')}</Notice>}
      <DetailActions title={`${row.draft.firstName} ${row.draft.lastName}`} icon={UserRound}
        actions={<>
          <HeaderButton variant="outline" onClick={close}>{t('backToRequests', 'Back to requests')}</HeaderButton>
          {row.status === 'review' && <>
            <HeaderButton variant="outline" onClick={() => setDecision('reject')}>{t('common.reject', 'Reject')}</HeaderButton>
            {row.stage < stages.length - 1 ?
              <HeaderButton onClick={() => void apply('advance')}>{t('completeStage', 'Complete stage')}</HeaderButton>
              : <HeaderButton onClick={() => setDecision('approve')}>{t('common.approve', 'Approve')}</HeaderButton>}
          </>}
        </>} />
      <div className="grid gap-3 xl:grid-cols-12">
        <Card className="min-w-0 shadow-none xl:col-span-8" contentClassName={tab === 'workflow' ? 'p-0' : undefined}
          tabs={<Tabs<'workflow' | 'profile'> label={t('requestDetails', 'Request details')} value={tab} onChange={setTab} items={[
            { value: 'workflow', label: t('workflow', 'Workflow') }, { value: 'profile', label: t('profile', 'Profile') },
          ]} />}>
          {tab === 'workflow' ? (
            <RecordTable dense rows={stages.map((label, id) => ({ id, label }))}
              empty={t('noStages', 'No workflow stages.')} columns={[
                { key: 'label', header: t('stage', 'Stage') },
                { key: 'status', header: t('common.status', 'Status'), align: 'right', render: item => {
                  if (item.id < row.stage || row.status === 'approved') return <StatusBadge tone="ok">{t('common.completed', 'Completed')}</StatusBadge>;
                  if (item.id === row.stage) return <StatusBadge tone={statusTone[row.status]}>{statusLabel}</StatusBadge>;
                  return <StatusBadge tone="muted">{t('common.pending', 'Pending')}</StatusBadge>;
                } },
              ]} />
          ) : (
            <div className="space-y-3">
      {error && <Notice tone="bad">{t('common.saveError', 'Unable to save changes.')}</Notice>}
              {wizardSteps.map(step => {
                const fields = hiringFields(t, step, row.type).filter(field => row.draft[field.key]);
                if (!fields.length) return null;
                return (
                  <section key={step}>
                    <h3 className="mb-2 text-sm font-semibold">{sections[step].label}</h3>
                    <dl className="grid gap-2 sm:grid-cols-2">
                      {fields.map(field => {
                        const value = row.draft[field.key];
                        const label = field.type === 'country'
                          ? WORLD_COUNTRIES.find(country => country.code === value.toLowerCase())?.name
                          : field.options?.find(option => option.id === value)?.label;
                        return (
                          <div key={field.key} className="min-w-0 break-words text-sm">
                            <dt className="text-xs text-slate-500">{field.label}</dt>
                            <dd>{label ?? value}</dd>
                          </div>
                        );
                      })}
                    </dl>
                  </section>
                );
              })}
            </div>
          )}
        </Card>
        <Card className="shadow-none xl:col-span-4" title={t('summary', 'Request summary')} icon={ClipboardList}>
          <dl className="space-y-2 text-sm">
            <div><dt className="text-xs text-slate-500">{t('common.status', 'Status')}</dt><dd><StatusBadge tone={statusTone[row.status]}>{statusLabel}</StatusBadge></dd></div>
            {[
              [t('hireType', 'Hire type'), typeLabel],
              [t('jobTitle', 'Job title'), row.draft.jobTitle],
              [t('common.startDate', 'Start date'), startDate],
              [t('location', 'Business location'), row.draft.location],
            ].map(([label, value]) => <div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </Card>
      </div>
      {decision && (
        <WorkforceDialog id="hiring-decision" size="sm" title={decision === 'reject' ? t('rejectRequest', 'Reject request') : t('approveRequest', 'Approve request')}
          icon={ClipboardList} close={() => setDecision(null)} t={t}
          saveLabel={decision === 'reject' ? t('common.reject', 'Reject') : t('common.approve', 'Approve')}
          submit={async event => { event.preventDefault(); if (await apply(decision)) setDecision(null); }}>
          <p className="text-sm">
            {decision === 'reject' ? t('confirmReject', 'Close this hiring request as rejected?')
              : t('confirmApprove', 'Confirm final approval for this hiring request?')}
          </p>
        </WorkforceDialog>
      )}
    </div>
  );
}

