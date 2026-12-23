import { useEffect } from 'react';
import { ArrowUpCircle, Clock3, IdCard, Package, UserCheck, Users } from 'lucide-react';
import { ui } from '../../i18n';
import type { ApiUser } from '../../services/api';
import type { Language } from '../../types';
import { toast } from '../../lib/toast';
import { HeaderButton } from '../ui/HeaderButton';
import { PageHeader } from '../ui/PageHeader';
import { StatusBadge } from '../ui/StatusBadge';
import { AdminSubscriptionModal } from './AdminSubscriptionModal';
import { TeamInvite } from './companyTeam/TeamInvite';
import { TeamMembers } from './companyTeam/TeamMembers';
import { TeamRoles } from './companyTeam/TeamRoles';
import { TeamStatistics } from './companyTeam/TeamStatistics';
import { licenceCount } from './companyTeam/team';
import { type TeamSection, useCompanyTeam } from './companyTeam/useCompanyTeam';

type Props = {
  lang: Language;
  onUserUpdated?: (user: ApiUser) => void;
  onUpgrade: () => void;
  pricingRefreshSignal: number;
};

export function CompanyTeamView({ lang, onUserUpdated, onUpgrade, pricingRefreshSignal }: Props) {
  const team = useCompanyTeam(lang, pricingRefreshSignal, onUserUpdated);
  const { t, licences, section, members, loading, isAdmin, isOwner } = team;
  const full = licences?.available === 0;
  const canUpgrade = isAdmin || isOwner;
  const planLabel = licences?.inactive ? t('inactivePlan') : (licences?.plan || '—');
  const subtitle = [team.displayName, licences?.inactive ? t('inactivePlan') : licences?.plan].filter(Boolean).join(' · ');
  const pending = members.filter(member => member.status === 'invited').length;
  const filters = [
    { id: 'members', label: ui(lang, 'team.tabs.members', 'Members') },
    { id: 'invite', label: t('invite') },
    { id: 'roles', label: ui(lang, 'team.tabs.roles', 'Roles') },
    { id: 'modules', label: t('modules') },
    { id: 'statistics', label: ui(lang, 'team.tabs.statistics', 'Statistics') },
  ];

  // Flash each transient condition once as a bottom-right toast instead of a static banner.
  const unavailable = team.licenceError || (!!licences && !licences.unlimited && licences.total === null);
  useEffect(() => { if (team.created) toast({ tone: 'success', title: t('created') }); }, [team.created]);
  useEffect(() => { if (team.error) toast({ tone: 'error', title: team.error }); }, [team.error]);
  useEffect(() => { if (unavailable) toast({ tone: 'warn', title: t('unavailable') }); }, [unavailable]);
  useEffect(() => {
    if (full) toast({ tone: 'warn', title: t('full'), description: canUpgrade ? t('usage') : t('ownerOnly') });
  }, [full, canUpgrade]);

  return <div className="space-y-2">
    <PageHeader icon={Users} title={t('title')} subtitle={subtitle} tone="violet"
      badge={<StatusBadge tone={full ? 'warn' : 'info'} icon={IdCard}>
        <span title={t('usage')}>{t('available')} · {licenceCount(licences, t)}</span>
      </StatusBadge>}
      actions={<HeaderButton onClick={isAdmin ? team.openOwnerPlan : onUpgrade}
        disabled={!canUpgrade || team.busy} title={canUpgrade ? t('upgrade') : t('ownerOnly')}>
        <ArrowUpCircle />{t('upgrade')}
      </HeaderButton>}
      filters={filters} activeFilter={section} onFilterChange={id => team.changeSection(id as TeamSection)}
      stats={[
        { label: t('activeLicences'), value: licences?.used ?? (loading ? '—' : members.filter(row => row.status === 'active').length), icon: UserCheck, tone: 'bg-emerald-500/10 text-emerald-500' },
        { label: t('pending'), value: loading ? '—' : pending, icon: Clock3, tone: 'bg-amber-500/10 text-amber-500' },
        { label: t('available'), value: loading ? '—' : licenceCount(licences, t), icon: IdCard, tone: 'bg-sky-500/10 text-sky-500' },
        { label: t('plan'), value: loading ? '—' : planLabel, icon: Package, tone: 'bg-violet-500/10 text-violet-500' },
      ]} />
    {section === 'members' && <TeamMembers team={team} />}
    {section === 'invite' && <TeamInvite team={team} />}
    {(section === 'roles' || section === 'modules') && <TeamRoles team={team} />}
    {section === 'statistics' && <TeamStatistics team={team} />}
    {team.adminTarget && <AdminSubscriptionModal open lang={lang} target={team.adminTarget}
      onClose={() => team.setAdminTarget(null)} onSaved={team.reload} />}
  </div>;
}
