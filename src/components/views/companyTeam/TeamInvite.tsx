import { Loader2, Mail, Search, Send, UserRoundCog } from 'lucide-react';
import { Label, TextField } from '../../modals/AddWarehouseModal/fields';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { IconSelect } from '../../ui/IconSelect';
import { Notice } from '../../ui/Notice';
import type { TeamRole } from './team';
import { roleTasks } from './copy';
import type { CompanyTeam } from './useCompanyTeam';

export function TeamInvite({ team }: { team: CompanyTeam }) {
  const { t, role, roleOptions, busy, userSearch, setUserSearch, email, setEmail, candidates } = team;
  const selected = roleOptions.find(option => option.value === role);
  return <Card className="shadow-none">
    <h2 className="text-sm font-black">{t('invite')}</h2>
    <form className="mt-4 grid items-start gap-4 md:grid-cols-2" onSubmit={event => {
      event.preventDefault();
      void team.assign(null, role);
    }}>
      <div className="space-y-3">
        <label className="block">
          <Label required>E-mail</Label>
          <TextField icon={Mail} type="email" placeholder="name@example.com" value={email}
            disabled={busy} required onChange={e => setEmail(e.target.value)} />
        </label>
        <label className="block">
          <Label>{t('existing')}</Label>
          <TextField icon={team.searching ? Loader2 : Search} value={userSearch}
            disabled={busy} placeholder={t('search')} onChange={e => setUserSearch(e.target.value)} />
        </label>
        {userSearch.trim().length >= 2 && !team.searching && !candidates.length &&
          <p className="text-sm text-slate-500">{t('empty')}</p>}
        {candidates.map(candidate =>
          <Button key={String(candidate.id)} type="button" variant="outline" disabled={busy}
            className="w-full justify-start" onClick={() => { setEmail(String(candidate.email || '')); setUserSearch(''); }}>
            <span className="truncate">{String(candidate.name || candidate.username)} · {String(candidate.email)}</span>
          </Button>)}
      </div>
      <div className="space-y-3">
        <div>
          <Label required>{t('role')}</Label>
          <IconSelect ariaLabel={t('role')} icon={UserRoundCog} value={role} options={roleOptions} disabled={busy}
            onChange={value => team.setRole(value as TeamRole)} placeholder={t('role')} />
        </div>
        {selected && <Notice>{roleTasks(role, team.lang).join(' · ')}</Notice>}
        <Button type="submit" disabled={busy || !selected || !email.trim()} className="gap-2">
          <Send className="size-4" />{t('send')}
        </Button>
      </div>
    </form>
  </Card>;
}
