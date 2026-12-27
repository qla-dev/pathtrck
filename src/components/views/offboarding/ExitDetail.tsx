import { useState } from 'react';
import { ClipboardList, UserMinus } from 'lucide-react';
import type { Language } from '../../../types';
import { HeaderButton } from '../../ui/HeaderButton';
import { Card } from '../../ui/Card';
import { Notice } from '../../ui/Notice';
import { RecordTable } from '../../ui/RecordTable';
import { StatusBadge, type StatusTone } from '../../ui/StatusBadge';
import { Tabs } from '../../ui/Tabs';
import { Toggle } from '../../ui/Toggle';
import { DetailActions, WorkforceDialog } from '../workforce/components';
import { formatDay, type Copy } from '../workforce/shared';
import { ExitNotes } from './ExitNotes';
import type { ExitCase, ExitStatus } from './useOffboarding';

export const statusTone: Record<ExitStatus, StatusTone> = { active: 'warn', completed: 'ok', cancelled: 'muted' };

export function ExitDetail({ row, employee, reason, type, stages, checklist, statusLabel, close, toggle, advance, cancel, note, busy, lang, t }: {
  row: ExitCase;
  employee: string;
  reason: string;
  type: string;
  stages: string[];
  checklist: { id: string; label: string }[];
  statusLabel: string;
  close: () => void;
  toggle: (id: string) => Promise<boolean>;
  advance: () => Promise<boolean>;
  cancel: () => Promise<boolean>;
  note: (text: string) => Promise<boolean>;
  lang: Language;
  busy: boolean;
  t: Copy;
}) {
  const [tab, setTab] = useState<'checklist' | 'stages'>('checklist');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState(false);
  const run = async (action: () => Promise<boolean>) => {
    setError(false);
    const ok = await action();
    if (!ok) setError(true);
    return ok;
  };
  const active = row.status === 'active';
  const finalStage = row.stage === stages.length - 1;
  const allChecked = checklist.every(item => row.checked.includes(item.id));

  return (
    <div className="space-y-3">
      {error && <Notice tone="bad">{t('common.saveError', 'Unable to save changes.')}</Notice>}
      <DetailActions title={employee} icon={UserMinus}
        actions={<>
          <HeaderButton variant="outline" onClick={close}>{t('backToCases', 'Back to cases')}</HeaderButton>
          {active && <>
            <HeaderButton variant="outline" onClick={() => setConfirmCancel(true)}>{t('cancelCase', 'Cancel offboarding')}</HeaderButton>
            <HeaderButton disabled={busy || (finalStage && !allChecked)} onClick={() => void run(advance)}>
              {finalStage ? t('complete', 'Complete offboarding') : t('advance', 'Advance stage')}
            </HeaderButton>
          </>}
        </>} />
      <div className="grid gap-3 xl:grid-cols-12">
        <Card className="min-w-0 shadow-none xl:col-span-8" contentClassName="p-0"
          tabs={<Tabs<'checklist' | 'stages'> label={t('caseDetails', 'Case details')} value={tab} onChange={setTab} items={[
            { value: 'checklist', label: t('checklist', 'Checklist'), count: row.checked.length },
            { value: 'stages', label: t('stages', 'Stages') },
          ]} />}>
          <dl className="grid grid-cols-2 gap-2 border-b border-slate-200 p-3 text-sm sm:grid-cols-4 dark:border-slate-800">
            {([
              [t('common.status', 'Status'), <StatusBadge tone={statusTone[row.status]}>{statusLabel}</StatusBadge>],
              [t('reason', 'Reason'), reason], [t('type', 'Departure type'), type],
              [t('lastDay', 'Last working day'), formatDay(lang, row.lastDay)],
              [t('noticeDate', 'Notice date'), formatDay(lang, row.noticeDate)],
            ] as const).map(([label, value]) => <div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd>{value}</dd></div>)}
          </dl>
          {tab === 'checklist' ? (
            <RecordTable dense rows={checklist} empty={t('noChecklist', 'No checklist items.')} columns={[
              { key: 'label', header: t('task', 'Task') },
              { key: 'checked', header: t('common.completed', 'Completed'), align: 'right', render: item => {
                const checked = row.checked.includes(item.id);
                return <Toggle aria-label={item.label} checked={checked} disabled={!active || busy} onClick={() => void run(() => toggle(item.id))} />;
              } },
            ]} />
          ) : (
            <RecordTable dense rows={stages.map((label, index) => ({ label, id: index }))}
              empty={t('noStages', 'No stages.')} columns={[
                { key: 'label', header: t('stage', 'Stage') },
                { key: 'status', header: t('common.status', 'Status'), align: 'right', render: item => {
                  if (item.id < row.stage || row.status === 'completed') return <StatusBadge tone="ok">{t('common.completed', 'Completed')}</StatusBadge>;
                  if (item.id === row.stage && active) return <StatusBadge tone="warn">{t('current', 'Current')}</StatusBadge>;
                  if (row.status === 'cancelled') return <StatusBadge tone="muted">{t('cancelled', 'Cancelled')}</StatusBadge>;
                  return <StatusBadge tone="muted">{t('common.pending', 'Pending')}</StatusBadge>;
                } },
              ]} />
          )}
        </Card>
        <ExitNotes notes={row.notes} add={active ? text => run(() => note(text)) : undefined} busy={busy} lang={lang} t={t} />
      </div>
      {confirmCancel && (
        <WorkforceDialog id="cancel-exit" size="sm" title={t('cancelCase', 'Cancel offboarding')} icon={ClipboardList}
          close={() => setConfirmCancel(false)} t={t} saveLabel={t('cancelCase', 'Cancel offboarding')}
          submit={async event => { event.preventDefault(); if (await run(cancel)) setConfirmCancel(false); }}>
          <p className="text-sm">{t('confirmCancel', 'Close this case as cancelled? Its checklist and notes will be kept.')}</p>
        </WorkforceDialog>
      )}
    </div>
  );
}

