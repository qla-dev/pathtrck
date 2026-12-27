import { useState } from 'react';
import { CircleCheck, Clock3, Plus, UserRoundPlus } from 'lucide-react';
import { Button } from '../../ui/Button';
import { HeaderButton } from '../../ui/HeaderButton';
import { Card } from '../../ui/Card';
import { PageHeader } from '../../ui/PageHeader';
import { RecordTable } from '../../ui/RecordTable';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { StatusBadge } from '../../ui/StatusBadge';
import { useWorkforceCompany, type WorkforceScope } from '../workforce/api';
import { WorkforceDataState } from '../workforce/WorkforceDataState';
import { SearchField } from '../workforce/components';
import { formatDay, workforceCopy, type WorkforceProps } from '../workforce/shared';
import { HiringDetail, statusTone } from './HiringDetail';
import { HiringWizard } from './HiringWizard';
import { useOnboarding, type HireStatus } from './useOnboarding';

export function OnboardingView(props: WorkforceProps & WorkforceScope) {
  const companyId = useWorkforceCompany(props.companyId);
  return <OnboardingScreen key={companyId} {...props} companyId={companyId} />;
}

function OnboardingScreen({ lang, companyId, preview = false }: WorkforceProps & { companyId: number; preview?: boolean }) {
  const t = workforceCopy(lang, 'onboarding');
  const data = useOnboarding(companyId, preview);
  const ready = preview || Boolean(data.data && !data.error);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<HireStatus | 'all'>('all');
  const [wizard, setWizard] = useState(false);
  const types = { driver: t('driver', 'Driver'), staff: t('staff', 'Other staff') };
  const statusLabels = {
    all: t('common.all', 'All'), review: t('review', 'In review'),
    approved: t('common.approved', 'Approved'), rejected: t('common.rejected', 'Rejected'),
  };
  const stages = [
    t('profileStage', 'Create profile'), t('documentsStage', 'Review documents'),
    t('contractStage', 'Contract and registration'), t('auditStage', 'Audit review'), t('approvalStage', 'Final approval'),
  ];
  const nameOf = (draft: { firstName: string; lastName: string }) => `${draft.firstName.trim()} ${draft.lastName.trim()}`;
  const visible = data.requests.filter(row => (filter === 'all' || row.status === filter)
    && nameOf(row.draft).toLocaleLowerCase(lang ?? 'en').includes(search.trim().toLocaleLowerCase(lang ?? 'en')));
  const active = data.active;
  const requests = t('requests', 'Hiring requests');

  return (
    <div className="min-w-0 list-fill space-y-3">
      <PageHeader title={t('title', 'Onboarding')} subtitle={t('subtitle', 'Hiring requests and employee onboarding workflows')}
        icon={UserRoundPlus} actions={<HeaderButton disabled={!ready} onClick={() => setWizard(true)}>
          <Plus />{t('newHire', 'New hiring request')}
        </HeaderButton>}
        stats={[
          { label: requests, value: data.requests.length, icon: UserRoundPlus },
          { label: statusLabels.review, value: data.requests.filter(row => row.status === 'review').length, icon: Clock3 },
          { label: statusLabels.approved, value: data.requests.filter(row => row.status === 'approved').length, icon: CircleCheck },
        ]} />
      {!ready ? <WorkforceDataState companyId={companyId} loading={data.loading} error={data.error} retry={data.refresh} t={t} /> : active ? (
        <HiringDetail key={active.id} row={active} stages={stages} statusLabel={statusLabels[active.status]}
          typeLabel={types[active.type]} startDate={formatDay(lang, active.draft.start)} close={() => data.setSelected('')}
          decide={action => data.decide(active.id, action)} t={t} />
      ) : (
        <Card className="list-fill shadow-none" contentClassName="p-0" title={`${requests} (${visible.length})`}
          headerAction={<div className="flex flex-wrap gap-3">
            <SegmentedControl<HireStatus | 'all'> wrap value={filter} onChange={setFilter} label={t('common.status', 'Status')}
              options={(Object.keys(statusLabels) as (HireStatus | 'all')[]).map(value => ({ value, label: statusLabels[value] }))} />
            <SearchField value={search} onChange={setSearch} t={t} />
          </div>}>
          <RecordTable rows={visible} minWidth="min-w-[650px]" empty={t('noRequests', 'No hiring requests match these filters.')} columns={[
            { key: 'name', header: t('common.name', 'Name'), render: row => nameOf(row.draft) },
            { key: 'type', header: t('hireType', 'Hire type'), render: row => types[row.type] },
            { key: 'location', header: t('location', 'Business location'), render: row => row.draft.location },
            { key: 'stage', header: t('stage', 'Stage'), render: row => `${row.stage + 1} / ${stages.length} · ${stages[row.stage]}` },
            { key: 'status', header: t('common.status', 'Status'), render: row => <StatusBadge tone={statusTone[row.status]}>{statusLabels[row.status]}</StatusBadge> },
            { key: 'actions', header: t('common.actions', 'Actions'), render: row => (
              <Button size="sm" variant="outline" onClick={() => data.setSelected(row.id)}>{t('common.open', 'Open')}</Button>
            ) },
          ]} />
        </Card>
      )}
      {wizard && <HiringWizard lang={lang} close={() => setWizard(false)} create={data.create} t={t} />}
    </div>
  );
}

