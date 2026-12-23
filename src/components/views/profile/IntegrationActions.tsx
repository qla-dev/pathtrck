import { Eye, RefreshCw, Save } from 'lucide-react';
import { Button } from '../../ui/Button';
import { ProfileFooter } from './ProfileForm';

type Props = {
  t: (key: string) => string;
  busy: boolean;
  canPreview?: boolean;
  canSync: boolean;
  onSave: () => void;
  onSync: (write: boolean) => void;
};

export function IntegrationActions({ t, busy, canPreview = true, canSync, onSave, onSync }: Props) {
  return (
    <ProfileFooter sticky={false}>
      <Button type="button" variant="outline" className="h-10 gap-2 max-sm:flex-auto max-sm:px-2 max-sm:text-xs"
        disabled={busy || !canPreview} onClick={() => onSync(false)}>
        <Eye size={16} />{t('preview')}
      </Button>
      <Button type="button" variant="outline" className="h-10 gap-2 max-sm:flex-auto max-sm:px-2 max-sm:text-xs"
        disabled={busy || !canSync} onClick={() => onSync(true)}>
        <RefreshCw size={16} />{t('ops_sync_now')}
      </Button>
      <Button type="button" className="h-10 gap-2 max-sm:flex-auto max-sm:px-2 max-sm:text-xs" disabled={busy} onClick={onSave}>
        <Save size={16} />{t('save')}
      </Button>
    </ProfileFooter>
  );
}
