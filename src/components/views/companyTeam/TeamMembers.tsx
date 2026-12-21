import { useState } from 'react';
import { Search, UserRoundCog } from 'lucide-react';
import { TextField } from '../../modals/AddWarehouseModal/fields';
import { Card } from '../../ui/Card';
import { IconSelect } from '../../ui/IconSelect';
import { RecordTable, type RecordColumn } from '../../ui/RecordTable';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { StatusBadge } from '../../ui/StatusBadge';
import { CopyInvitation } from '../../workspace/CompanyInvitation';
import { type Member, roleIcons, statusTone } from './team';
import type { CompanyTeam } from './useCompanyTeam';

export function TeamMembers({ team }: { team: CompanyTeam }) {
  const { t, members, roleOptions, busy, assign } = team;
  const [filter, setFilter] = useState<'all' | Member['status']>('all');
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const visible = members.filter(row => (filter === 'all' || row.status === filter)
    && [row.name, row.email, t(row.role)].some(value => value.toLowerCase().includes(query)));
  const status = (row: Member) => <StatusBadge tone={statusTone[row.status]}>{t(row.status)}</StatusBadge>;
  const columns: RecordColumn<Member>[] = [
    { key: 'name', header: t('member'), render: row => {
      const Icon = roleIcons[row.role];
      return <div className="flex items-center gap-2.5 py-2">
        <div className="hidden size-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500 sm:flex">
          <Icon className="size-4" />
        </div>
        <div className="min-w-0 max-w-[38vw] sm:max-w-[32vw]">
          <div className="truncate font-bold text-slate-900 dark:text-white" title={row.name}>{row.name}</div>
          <div className="truncate text-xs text-slate-500" title={row.email}>{row.email}</div>
          <div className="mt-1 sm:hidden">{status(row)}</div>
        </div>
      </div>;
    } },
    { key: 'status', header: t('status'), className: 'hidden sm:table-cell', render: status },
    { key: 'role', header: t('role'), render: row => {
      const Icon = roleIcons[row.role];
      return <div className="flex flex-wrap items-center justify-between gap-2 py-2">
        {row.canManage && roleOptions.some(option => option.value === row.role)
          ? <IconSelect value={row.role} options={roleOptions} icon={UserRoundCog} disabled={busy}
              onChange={value => void assign(row, value)} ariaLabel={t('role') + ' · ' + row.name}
              className="w-36 sm:w-48" placeholder={t('role')} />
          : <span className="flex items-center gap-2 px-1 text-sm font-medium">
              <Icon className="size-4 text-slate-500" />{t(row.role)}
            </span>}
        {row.token && <CopyInvitation token={row.token} />}
      </div>;
    } },
  ];

  return <Card className="shadow-none" contentClassName="p-0">
    <div className="space-y-3 border-b border-slate-200 p-3 dark:border-slate-800 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-black text-slate-900 dark:text-white">{t('people')}</h2>
          <StatusBadge tone="info">{visible.length} / {members.length}</StatusBadge>
        </div>
        <SegmentedControl<typeof filter> label={t('status')} value={filter} onChange={setFilter} wrap
          options={(['all','active','invited','inactive','expired'] as const)
            .filter(id => id !== 'expired' || members.some(row => row.status === id))
            .map(value => ({ value, label: t(value) }))} />
      </div>
      <div className="max-w-md">
        <TextField icon={Search} type="search" aria-label={t('search')} placeholder={t('search')}
          value={search} onChange={event => setSearch(event.target.value)} />
      </div>
    </div>
    <RecordTable rows={visible} columns={columns} loading={team.loading} empty={t('empty')}
      error={team.listError} onRetry={team.reload} />
  </Card>;
}
