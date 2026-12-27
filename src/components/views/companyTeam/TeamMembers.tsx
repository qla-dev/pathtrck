import { IconTile } from '../../ui/IconTile';
import { useState } from 'react';
import { Eye, Pencil, Search } from 'lucide-react';
import { formatDate } from '../../../lib/dates';
import { LoadLocationFlag } from '../../load/LoadLocationFlag';
import { TextField } from '../../modals/AddWarehouseModal/fields';
import { Card } from '../../ui/Card';
import { TableActionButton } from '../../ui/TableActionButton';
import { RecordTable, type RecordColumn } from '../../ui/RecordTable';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { StatusBadge } from '../../ui/StatusBadge';
import { CopyInvitation } from '../../workspace/CompanyInvitation';
import { type Member, roleIcons, statusTone } from './team';
import { TeamMemberDialog } from './TeamMemberDialog';
import { TeamMemberDetail } from './TeamMemberDetail';
import type { CompanyTeam } from './useCompanyTeam';

export function TeamMembers({ team }: { team: CompanyTeam }) {
  const { t, members, roleOptions, busy } = team;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const viewing = members.find(member => member.id === viewingId);
  const canEdit = (member: Member) => team.active?.can_manage_team && member.canManage &&
    roleOptions.some(option => option.value === member.role);
  const editing = members.find(member => member.id === editingId && canEdit(member));
  const [filter, setFilter] = useState<'all' | Member['status']>('all');
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const visible = members.filter(row => (filter === 'all' || row.status === filter)
    && [row.name, row.email, row.username, row.phone, row.countryCode, t(row.role)]
      .some(value => value?.toLowerCase().includes(query)));
  const status = (row: Member) => <StatusBadge tone={statusTone[row.status]}>{t(row.status)}</StatusBadge>;
  const columns: RecordColumn<Member>[] = [
    { key: 'name', header: t('member'), render: row => {
      const Icon = roleIcons[row.role];
      return <div className="flex items-center gap-2.5 py-2">
        <IconTile className="hidden size-9 rounded-xl bg-violet-500/10 text-violet-500 sm:flex">
          <Icon className="size-4" />
        </IconTile>
        <div className="min-w-0 max-w-[calc(100vw-10rem)] sm:max-w-56 xl:max-w-64">
          <div className="truncate font-bold text-slate-900 dark:text-white" title={row.name}>{row.name}</div>
          <div className="truncate text-xs text-slate-500" title={row.email}>{row.email}</div>
          <div className="mt-1 space-y-1 text-xs sm:hidden">
            {row.username && <div className="truncate text-slate-500">@{row.username}</div>}
            <div className="flex flex-wrap items-center gap-1.5">{status(row)}{t(row.role)}</div>
            {(row.countryCode || row.phone) && <div className="flex items-center gap-1.5">
              {row.countryCode && <><LoadLocationFlag countryCode={row.countryCode} />{row.countryCode}</>}
              <span className="truncate">{row.phone}</span>
            </div>}
            {row.joinedAt && <div className="text-slate-500">{t('joined')} · {formatDate(row.joinedAt, team.lang)}</div>}
          </div>
        </div>
      </div>;
    } },
    { key: 'username', header: t('username'), className: 'hidden max-w-40 sm:table-cell' },
    { key: 'phone', header: t('phone'), className: 'hidden tabular-nums sm:table-cell' },
    { key: 'countryCode', header: t('country'), className: 'hidden sm:table-cell', render: row => row.countryCode && (
      <span className="inline-flex items-center gap-2">
        <LoadLocationFlag countryCode={row.countryCode} />{row.countryCode}
      </span>
    ) },
    { key: 'joinedAt', header: t('joined'), className: 'hidden sm:table-cell', render: row => formatDate(row.joinedAt, team.lang) },
    { key: 'status', header: t('status'), className: 'hidden sm:table-cell', render: status },
    { key: 'role', header: t('role'), className: 'hidden sm:table-cell', render: row => {
      const Icon = roleIcons[row.role];
      return <span className="inline-flex items-center gap-2 font-medium">
        <Icon className="size-4 text-slate-500" />{t(row.role)}
      </span>;
    } },
    { key: 'actions', header: t('actions'), align: 'right', className: 'w-px', render: row =>
      <div className="flex items-center justify-end gap-1">
        <TableActionButton icon={Eye} label={t('viewDetails')} onClick={() => setViewingId(row.id)} />
        {row.token ? <CopyInvitation token={row.token} /> : canEdit(row)
          ? <TableActionButton icon={Pencil} label={t('edit')} disabled={busy} onClick={() => setEditingId(row.id)} />
          : null}
      </div> },
  ];

  return <Card className="list-fill min-w-0 shadow-none" contentClassName="p-0">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4 dark:border-slate-800">
      <div className="min-w-48 max-w-md flex-1">
        <TextField icon={Search} type="search" aria-label={t('searchMembers')} placeholder={t('searchMembers')}
          value={search} onChange={event => setSearch(event.target.value)} />
      </div>
      <SegmentedControl<typeof filter> label={t('status')} value={filter} onChange={setFilter} wrap
        options={(['all','active','invited','inactive','expired'] as const)
          .filter(id => id !== 'expired' || members.some(row => row.status === id))
          .map(value => ({ value, label: t(value) }))} />
      <span className="sr-only" role="status">{t('people')} {visible.length} / {members.length}</span>
    </div>
    <RecordTable rows={visible} columns={columns} loading={team.loading} empty={t('empty')}
      error={team.listError} onRetry={team.reload} />
    {editing && <TeamMemberDialog key={editing.id} team={team} member={editing} onClose={() => setEditingId(null)} />}
    {viewing && <TeamMemberDetail key={viewing.id} team={team} member={viewing} onClose={() => setViewingId(null)} />}
  </Card>;
}
