import { useId, type FormEvent, type ReactNode } from 'react';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';

export const adminFieldClass = 'h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-primary dark:border-slate-700 dark:bg-slate-950 dark:text-white';
export const AdminField = ({ label, children }: { label: string; children: ReactNode }) => <label className="block"><span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">{label}</span>{children}</label>;

export const AdminFormModal = ({ open, title, description, submitting, error, onClose, onSubmit, children }: { open: boolean; title: string; description: string; submitting: boolean; error: string; onClose: () => void; onSubmit: () => void; children: ReactNode }) => {
  const formId = useId();
  if (!open) return null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!submitting) onSubmit();
  };

  return <Dialog
    size="lg"
    title={title}
    subtitle={description}
    onClose={onClose}
    closeDisabled={submitting}
    closeOnBackdrop
    closeLabel="Close"
    footer={<>
      <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
      <Button type="submit" form={formId} disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</Button>
    </>}
  >
    <form id={formId} onSubmit={submit} className="space-y-4">
      {error && <Notice tone="bad">{error}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </form>
  </Dialog>;
};
