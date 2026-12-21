import { CheckCircle2, Eye, MinusCircle } from 'lucide-react';
import { ui } from '../../../i18n';
import { cn } from '../../../lib/cn';
import { accessLevel, FEATURE_LABELS, FEATURE_ORDER } from '../../../lib/permissions';
import { Card } from '../../ui/Card';
import { Notice } from '../../ui/Notice';
import { RolePermissionsCard } from '../../ui/RolePermissionsCard';
import { roleTasks } from './copy';
import { type TeamRole, teamRoles, roleIcons } from './team';
import type { CompanyTeam } from './useCompanyTeam';

const ROLE_VISUALS: Record<TeamRole, { tone: string; shell: string }> = {
  company: { tone: 'bg-amber-500/15 text-amber-600 dark:text-amber-300', shell: 'border-amber-200/80 bg-gradient-to-br from-amber-50 to-white dark:border-amber-900/50 dark:from-amber-950/30 dark:to-slate-900' },
  manager: { tone: 'bg-violet-500/15 text-violet-600 dark:text-violet-300', shell: 'border-violet-200/80 bg-gradient-to-br from-violet-50 to-white dark:border-violet-900/50 dark:from-violet-950/30 dark:to-slate-900' },
  dispatcher: { tone: 'bg-sky-500/15 text-sky-600 dark:text-sky-300', shell: 'border-sky-200/80 bg-gradient-to-br from-sky-50 to-white dark:border-sky-900/50 dark:from-sky-950/30 dark:to-slate-900' },
  customs_officer: { tone: 'bg-teal-500/15 text-teal-600 dark:text-teal-300', shell: 'border-teal-200/80 bg-gradient-to-br from-teal-50 to-white dark:border-teal-900/50 dark:from-teal-950/30 dark:to-slate-900' },
  warehouse: { tone: 'bg-slate-500/15 text-slate-600', shell: 'border-slate-200 dark:border-slate-800' },
  user: { tone: 'bg-slate-500/15 text-slate-600', shell: 'border-slate-200 dark:border-slate-800' },
  finance: { tone: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300', shell: 'border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-white dark:border-emerald-900/50 dark:from-emerald-950/30 dark:to-slate-900' },
  driver: { tone: 'bg-orange-500/15 text-orange-600 dark:text-orange-300', shell: 'border-orange-200/80 bg-gradient-to-br from-orange-50 to-white dark:border-orange-900/50 dark:from-orange-950/30 dark:to-slate-900' },
};

export function TeamRoles({ team }: { team: CompanyTeam }) {
  const { t, lang, user, active, section } = team;
  const permissionsLabel = t('responsibilities');
  const context = {
    hasWarehouse: Boolean(user?.have_warehouse), hasFleet: Boolean(user?.have_fleet),
    warehouseCompany: Boolean(active?.warehouse_first),
  };
  const labels = {
    heading: t('modules'),
    full: ui(lang, 'team.accessFull', 'Full'), view: ui(lang, 'team.accessView', 'View'),
    none: ui(lang, 'team.accessNone', 'None'),
  };

  return <>
    {section === 'modules' && <Notice>{t('reference')}</Notice>}
    <div className={cn('grid gap-3', section === 'roles' && 'md:grid-cols-2')}>
    {teamRoles.map(role => {
      const permissions = roleTasks(role, lang);
      const visual = ROLE_VISUALS[role];
      const RoleIcon = roleIcons[role];
      if (section === 'roles') {
        return <RolePermissionsCard key={role} title={t(role)} permissions={permissions}
          permissionsLabel={permissionsLabel} icon={RoleIcon} {...visual} />;
      }
      const modules = FEATURE_ORDER.map(key => ({
        key, label: ui(lang, FEATURE_LABELS[key].key, FEATURE_LABELS[key].fallback),
        level: accessLevel(role, key, context),
      }));
      return <Card key={role} className={cn('shadow-none', visual.shell)} contentClassName="p-4">
        <div className="grid gap-4 lg:grid-cols-[minmax(13rem,0.7fr)_minmax(0,1.8fr)] lg:items-start">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', visual.tone)}><RoleIcon className="h-4 w-4" /></div>
              <div><p className="font-black text-slate-900 dark:text-white">{t(role)}</p><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{permissions.length} {permissionsLabel}</p></div>
            </div>
            <ul className="mt-3 grid gap-1.5">
              {permissions.map((permission) => <li key={permission} className="flex items-start gap-2 rounded-lg bg-white/70 px-2.5 py-2 text-xs font-medium text-slate-600 dark:bg-slate-950/50 dark:text-slate-300"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />{permission}</li>)}
            </ul>
          </div>
          <div className="grid gap-1.5">
            <div className="flex items-center justify-between gap-3"><p className="text-[10px] font-black uppercase tracking-[0.12em] text-slate-400">{labels.heading}</p><div className="flex gap-1.5 text-[10px] font-black"><span className="text-emerald-600">{labels.full}</span><span className="text-amber-600">{labels.view}</span><span className="text-slate-400">{labels.none}</span></div></div>
            <div className="grid gap-1 sm:grid-cols-2 xl:grid-cols-3">
              {modules.map((module) => {
                const ModuleIcon = module.level === 'full' ? CheckCircle2 : module.level === 'view' ? Eye : MinusCircle;
                const statusClass = module.level === 'full' ? 'text-emerald-600 bg-emerald-500/10' : module.level === 'view' ? 'text-amber-600 bg-amber-500/10' : 'text-slate-400 bg-slate-400/10';
                return <div key={module.key} className="flex min-w-0 items-center justify-between gap-2 rounded-lg bg-white/70 px-2.5 py-2 dark:bg-slate-950/50"><span className={cn('truncate text-xs font-medium', module.level === 'none' ? 'text-slate-400 line-through dark:text-slate-600' : 'text-slate-700 dark:text-slate-200')}>{module.label}</span><span className={cn('inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full', statusClass)} title={labels[module.level]}><ModuleIcon className="h-3 w-3" /></span></div>;
              })}
            </div>
          </div>
        </div>
      </Card>;
    })}
    </div>
  </>;
}
