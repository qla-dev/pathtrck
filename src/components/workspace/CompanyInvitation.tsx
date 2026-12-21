import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Building2, Check, Copy, KeyRound, Loader2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { SectionCard, TextField } from '../modals/AddWarehouseModal/fields';
import { useWorkspace } from './useWorkspace';
import { workspaceText } from './workspaceCopy';

export function JoinCompanyDialog({ onClose }: { onClose: () => void }) {
  const { lang, join, user } = useWorkspace();
  const formId = useId();
  const form = useRef<HTMLFormElement>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const token = code.trim();
  const canSubmit = token.length === 64 && !busy;

  useLayoutEffect(() => {
    form.current?.querySelector('input')?.focus();
  }, []);

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setFailed(false);
    try {
      await join(token);
      onClose();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog size="sm" fullscreen={false} icon={Building2} title={workspaceText(lang, 'join')}
      subtitle={<span className="break-all">{user?.email}</span>}
      closeLabel={workspaceText(lang, 'close')} closeDisabled={busy} onClose={onClose}
      footer={<>
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{workspaceText(lang, 'cancel')}</Button>
        <Button type="submit" form={formId} disabled={!canSubmit} className="gap-2">
          {busy && <Loader2 className="size-4 animate-spin" />}{workspaceText(lang, 'confirm')}
        </Button>
      </>}>
      <form ref={form} id={formId} className="space-y-3" onSubmit={e => { e.preventDefault(); void submit(); }}>
        <SectionCard icon={KeyRound} title={workspaceText(lang, 'code')} subtitle={workspaceText(lang, 'codeHint')}>
          <TextField required autoComplete="off" autoCapitalize="none" spellCheck={false}
            aria-label={workspaceText(lang, 'code')} value={code} disabled={busy} invalid={failed} aria-invalid={failed}
            onChange={e => { setFailed(false); setCode(e.target.value); }} />
        </SectionCard>
        {failed && <Notice tone="bad">{workspaceText(lang, 'invalid')}</Notice>}
      </form>
    </Dialog>
  );
}

export function CopyInvitation({ token }: { token: string }) {
  const { lang } = useWorkspace();
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(token);
      setState('copied');
    } catch {
      setState('manual');
    }
  };
  if (state === 'manual') return <TextField readOnly value={token} aria-label={workspaceText(lang, 'code')}
    onFocus={event => event.target.select()} />;
  return <Button size="sm" className="gap-2" type="button" variant="outline" onClick={() => void copy()}>
    {state === 'copied' ? <Check className="size-4" /> : <Copy className="size-4" />}
    {workspaceText(lang, state === 'copied' ? 'copied' : 'copy')}
  </Button>;
}
