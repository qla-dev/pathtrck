import { CheckCircle2, Eye, MinusCircle, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ui } from '../../../i18n';
import { cn } from '../../../lib/cn';
import { formatDate } from '../../../lib/dates';
import { accessLevel, FEATURE_LABELS, FEATURE_ORDER, type AccessLevel } from '../../../lib/permissions';
import { LoadLocationFlag } from '../../load/LoadLocationFlag';
import { Dialog } from '../../ui/Dialog';
import { StatusBadge } from '../../ui/StatusBadge';
import { Tabs, type TabItem } from '../../ui/Tabs';
import { workforceCopy } from '../workforce/shared';
import { TeamMemberRecords } from './TeamMemberRecords';
import type { RecordSection } from './useEmployeeRecords';
import { roleTasks } from './copy';
import { type Member, roleIcons, statusTone } from './team';
import type { CompanyTeam } from './useCompanyTeam';

const LEVEL_ICON: Record<AccessLevel, LucideIcon> = { full: CheckCircle2, view: Eye, none: MinusCircle };
const LEVEL_CLASS: Record<AccessLevel, string> = {
  full: 'text-emerald-600 bg-emerald-500/10',
  view: 'text-amber-600 bg-amber-500/10',
  none: 'text-slate-400 bg-slate-400/10',
};

type Section = 'profile' | 'access' | RecordSection;
export function TeamMemberDetail({ team, member, onClose }: { team: CompanyTeam; member: Member; onClose: () => void }) {
  const { t, lang, user, active, hrEnabled = true } = team;
  const [section, setSection] = useState<Section>('profile');
  const companyId = !active?.personal && active?.can_manage_team ? Number(active.id) || 0 : 0;
  const userId = member.userId ?? 0;
  const recordTabs: { value: RecordSection; fallback: string }[] = [
    { value: 'absences', fallback: 'Absences' },
    { value: 'timeTracking', fallback: 'Time tracking' },
    { value: 'shiftPlanner', fallback: 'Shift planner' },
    { value: 'payroll', fallback: 'Payroll' },
    { value: 'offboarding', fallback: 'Offboarding' },
  ];
  const tabs: TabItem<Section>[] = [
    { value: 'profile', label: t('profile') },
    { value: 'access', label: t('roleAccess') },
  ];
  if (hrEnabled && companyId && userId) {
    tabs.push(...recordTabs.map(({ value, fallback }) => ({
      value, label: workforceCopy(lang, value)('title', fallback),
    })));
  }
  const activeSection = tabs.some(tab => tab.value === section) ? section : 'profile';
  const RoleIcon = roleIcons[member.role];
  const context = {
    hasWarehouse: Boolean(user?.have_warehouse),
    hasFleet: Boolean(user?.have_fleet),
    warehouseCompany: Boolean(active?.warehouse_first),
  };
  const legend = {
    full: ui(lang, 'team.accessFull', 'Full'),
    view: ui(lang, 'team.accessView', 'View'),
    none: ui(lang, 'team.accessNone', 'None'),
  };
  const modules = FEATURE_ORDER.map(key => ({
    key,
    label: ui(lang, FEATURE_LABELS[key].key, FEATURE_LABELS[key].fallback),
    level: accessLevel(member.role, key, context),
  }));
  const responsibilities = roleTasks(member.role, lang);
  const facts: { label: string; value: ReactNode }[] = [
    { label: t('email'), value: member.email || '—' },
    { label: t('username'), value: member.username ? `@${member.username}` : '—' },
    { label: t('phone'), value: member.phone || '—' },
    {
      label: t('country'),
      value: member.countryCode
        ? <span className="inline-flex items-center gap-1.5"><LoadLocationFlag countryCode={member.countryCode} />{member.countryCode}</span>
        : '—',
    },
    { label: t('joined'), value: member.joinedAt ? formatDate(member.joinedAt, lang) : '—' },
    {
      label: t('role'),
      value: <span className="inline-flex items-center gap-1.5"><RoleIcon className="size-4 text-slate-500" />{t(member.role)}</span>,
    },
  ];

  return <Dialog title={t('memberDetails')} subtitle={member.name} icon={RoleIcon} size="lg"
    fullscreen={false} onClose={onClose} closeLabel={t('close')}>
    <div className="space-y-3">
      {member.status !== 'active' && <StatusBadge tone={statusTone[member.status]}>{t(member.status)}</StatusBadge>}

      <Tabs<Section> value={activeSection} onChange={setSection} label={t('memberDetails')} items={tabs} variant="pills" />
      {activeSection === 'profile' && (
        <dl className="grid gap-3 sm:grid-cols-2">
          {facts.map(fact => <div key={fact.label} className="min-w-0">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{fact.label}</dt>
            <dd className="mt-0.5 truncate text-sm font-medium text-slate-700 dark:text-slate-200">{fact.value}</dd>
          </div>)}
        </dl>
      )}

      {activeSection === 'access' && <>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">{t('modules')}</h3>
          <div className="flex flex-wrap gap-3 text-xs font-semibold">
            <StatusBadge tone="ok">{legend.full}</StatusBadge>
            <StatusBadge tone="warn">{legend.view}</StatusBadge>
            <StatusBadge tone="muted">{legend.none}</StatusBadge>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {modules.map(module => {
            const Icon = LEVEL_ICON[module.level];
            return <div key={module.key} className="flex min-w-0 items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-2 dark:bg-slate-950/50">
              <span className={cn('truncate text-xs font-medium', module.level === 'none' ? 'text-slate-400 line-through dark:text-slate-600' : 'text-slate-700 dark:text-slate-200')}>{module.label}</span>
              <span className={cn('inline-flex size-5 shrink-0 items-center justify-center rounded-full', LEVEL_CLASS[module.level])} title={legend[module.level]}><Icon className="size-3" /></span>
            </div>;
          })}
        </div>
      </section>

      {responsibilities.length > 0 && <section className="grid gap-3">
        <h3 className="text-sm font-semibold">{t('responsibilities')}</h3>
        <ul className="grid gap-3">
          {responsibilities.map(item => <li key={item} className="flex items-start gap-2 text-xs font-medium text-slate-600 dark:text-slate-300"><CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-500" />{item}</li>)}
        </ul>
      </section>}
      </>}
      {activeSection !== 'profile' && activeSection !== 'access' && (
        <TeamMemberRecords key={`${companyId}:${userId}:${activeSection}`} companyId={companyId} userId={userId}
          section={activeSection} lang={lang} empty={t('recordEmpty')} />
      )}
    </div>
  </Dialog>;
}
