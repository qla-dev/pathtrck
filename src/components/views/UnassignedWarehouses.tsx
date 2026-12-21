import { useState } from 'react';
import { Warehouse } from 'lucide-react';
import { api } from '../../services/api';
import { Label } from '../modals/AddWarehouseModal/fields';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { IconSelect } from '../ui/IconSelect';
import { Notice } from '../ui/Notice';
import { useWorkspace } from '../workspace/useWorkspace';
import { workspaceText } from '../workspace/workspaceCopy';

export type UnassignedFacility = { id: number; name: string; city?: string };

export function UnassignedWarehouses({ facilities, migrationPending, onLinked }: {
  facilities: UnassignedFacility[];
  migrationPending?: boolean;
  onLinked: () => void;
}) {
  const { companyId, displayName, lang } = useWorkspace();
  const [selection, setSelection] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (migrationPending) return <Notice tone="warn">{workspaceText(lang, 'migration')}</Notice>;
  if (!companyId || !facilities.length) return null;

  const selected = facilities.find(row => row.id === Number(selection));
  const link = async () => {
    if (!selected || !companyId || busy) return;
    setBusy(true);
    setError('');
    try {
      await api.warehouses.linkCompany(selected.id, companyId);
      onLinked();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : workspaceText(lang, 'error'));
    } finally {
      setBusy(false);
    }
  };

  return <Card className="shadow-none">
    <div className="flex flex-wrap items-end gap-3">
      <div className="min-w-0 grow space-y-1">
        <Label>{workspaceText(lang, 'unassigned')}</Label>
        <IconSelect icon={Warehouse} searchable disabled={busy} value={selection} onChange={setSelection}
          options={facilities.map(row => ({
            value: String(row.id), label: [row.name, row.city].filter(Boolean).join(' · '), icon: Warehouse,
          }))}
          ariaLabel={workspaceText(lang, 'unassigned')} placeholder={workspaceText(lang, 'unassigned')}
          searchPlaceholder={workspaceText(lang, 'unassigned')} noResults={workspaceText(lang, 'empty')} />
      </div>
      <Button disabled={!selected || busy} onClick={() => void link()}>{workspaceText(lang, 'link')} {displayName}</Button>
    </div>
    {error && <Notice tone="bad" className="mt-2">{error}</Notice>}
  </Card>;
}
