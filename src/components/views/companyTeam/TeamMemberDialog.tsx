import { useId, useState } from 'react';
import { Loader2, UserRoundCog } from 'lucide-react';
import { Label, SelectField } from '../../modals/AddWarehouseModal/fields';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { Notice } from '../../ui/Notice';
import { workspaceText } from '../../workspace/workspaceCopy';
import type { Member } from './team';
import type { CompanyTeam } from './useCompanyTeam';

type Props = { team: CompanyTeam; member: Member; onClose: () => void };

export function TeamMemberDialog({ team, member, onClose }: Props) {
  const { t, lang, busy, roleOptions, assign } = team;
  const formId = useId();
  const [role, setRole] = useState<string>(member.role);
  const [attempted, setAttempted] = useState(false);
  const canSave = !busy && role !== member.role && roleOptions.some(option => option.value === role);

  return (
    <Dialog size="sm" fullscreen={false} icon={UserRoundCog} title={t('editMember')}
      subtitle={<span className="break-words">{[member.name, member.email].filter(Boolean).join(' · ')}</span>}
      closeLabel={workspaceText(lang, 'close')} closeDisabled={busy} onClose={onClose}
      footer={<>
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{workspaceText(lang, 'cancel')}</Button>
        <Button type="submit" form={formId} disabled={!canSave} className="gap-2">
          {busy && <Loader2 className="size-4 animate-spin" />}{t('save')}
        </Button>
      </>}>
      <form id={formId} className="grid gap-3" onSubmit={async event => {
        event.preventDefault();
        if (!canSave) return;
        setAttempted(true);
        if (await assign(member, role)) onClose();
      }}>
        <label>
          <Label required>{t('role')}</Label>
          <SelectField icon={UserRoundCog} aria-label={t('role')} disabled={busy}
            value={role} onChange={event => { setAttempted(false); setRole(event.target.value); }}>
            {roleOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </SelectField>
        </label>
        {attempted && team.error && <Notice static tone="bad">{team.error}</Notice>}
      </form>
    </Dialog>
  );
}
