import { useState } from 'react';
import { ShieldCheck, UserRound } from 'lucide-react';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { IconSelect } from '../../ui/IconSelect';
import { Notice } from '../../ui/Notice';
import { StatusBadge } from '../../ui/StatusBadge';
import { Label } from '../../modals/AddWarehouseModal/fields';
import { useWorkspace } from '../../workspace/useWorkspace';
import { workspaceText } from '../../workspace/workspaceCopy';
import { type Accounting, type PermissionMember, usePermissionMembers } from './shared';

export function PermissionsPanel({ acc }: { acc: Accounting }) {
  const { lang, displayName } = useWorkspace();
  const { t, context, company, busy, run, send } = acc;
  const { members, updated, loading, error } = usePermissionMembers(company);
  const [draft, setDraft] = useState<PermissionMember>();
  const [saved, setSaved] = useState<PermissionMember>();
  const selected = draft ?? members.find(row => row.id === context?.user_id) ?? members[0];
  const save = async () => {
    if (!selected || busy) return;
    setSaved(undefined);
    const ok = await run(() => send('permissions', { user_id: selected.id, abilities: selected.abilities }));
    if (ok) {
      updated(selected);
      setSaved(selected);
    }
  };

  return <Card className="shadow-none" contentClassName="p-0">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4 dark:border-slate-800">
      <h3 className="text-sm font-black">{t('permissions')}</h3>
      <StatusBadge tone="info" icon={ShieldCheck}>{displayName}</StatusBadge>
    </div>
    <form className="space-y-4 p-4" onSubmit={event => { event.preventDefault(); void save(); }}>
      {error && <Notice tone="bad">{error}</Notice>}
      <div className="max-w-md space-y-1.5">
        <Label>{workspaceText(lang, 'member')}</Label>
        <IconSelect icon={UserRound} searchable disabled={loading || busy}
          value={selected ? String(selected.id) : ''}
          options={members.map(row => ({ value: String(row.id), label: `${row.name} · ${row.email}`, icon: UserRound }))}
          onChange={id => setDraft(members.find(row => row.id === Number(id)))}
          ariaLabel={workspaceText(lang, 'member')} placeholder={workspaceText(lang, 'member')}
          searchPlaceholder={workspaceText(lang, 'findMember')} noResults={workspaceText(lang, 'empty')} />
      </div>
      {selected && <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {context?.available_abilities.map(ability => <label key={ability}
          className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold has-[:checked]:border-primary has-[:checked]:bg-primary/5 dark:border-slate-800">
          <input type="checkbox" disabled={busy} checked={selected.abilities.includes(ability)}
            onChange={event => setDraft({ ...selected, abilities: event.target.checked
              ? [...selected.abilities, ability] : selected.abilities.filter(value => value !== ability) })} />
          {t(ability)}
        </label>)}
      </div>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={busy || !selected}>{t('grant')}</Button>
        {saved && saved === selected && <span role="status" className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
          {workspaceText(lang, 'permissionsSaved')}
        </span>}
      </div>
    </form>
  </Card>;
}
