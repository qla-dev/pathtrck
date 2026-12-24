import { useState, type FormEvent, type ReactNode } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Search, UserRound, type LucideIcon } from 'lucide-react';
import { Label, TextField } from '../../modals/AddWarehouseModal/fields';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Dialog } from '../../ui/Dialog';
import { IconSelect } from '../../ui/IconSelect';
import type { Copy, Employee } from './shared';

export function EmployeeField({ employees, value, onChange, t }: {
  employees: readonly Employee[];
  value: string;
  onChange: (value: string) => void;
  t: Copy;
}) {
  const label = t('common.employee', 'Employee');
  return (
    <div>
      <Label required>{label}</Label>
      <IconSelect searchable icon={UserRound} ariaLabel={label} value={value} onChange={onChange}
        placeholder={t('common.chooseEmployee', 'Choose employee')}
        searchPlaceholder={t('common.search', 'Search')}
        noResults={t('common.noOptions', 'No options found')}
        options={employees.map(person => ({ value: String(person.id), label: person.name, icon: UserRound }))} />
    </div>
  );
}

export function SearchField({ value, onChange, t }: {
  value: string;
  onChange: (value: string) => void;
  t: Copy;
}) {
  const label = t('common.search', 'Search');
  return <TextField type="search" icon={Search} aria-label={label} placeholder={label} value={value}
    onChange={event => onChange(event.target.value)} />;
}

export function PeriodControls({ label, previous, next, t }: {
  label: string;
  previous: () => void;
  next: () => void;
  t: Copy;
}) {
  return (
    <div className="flex items-center gap-1">
      <Button type="button" variant="outline" size="sm" onClick={previous} aria-label={t('common.previous', 'Previous')}>
        <ChevronLeft size={15} />
      </Button>
      <span className="px-1 text-center text-xs font-semibold">{label}</span>
      <Button type="button" variant="outline" size="sm" onClick={next} aria-label={t('common.next', 'Next')}>
        <ChevronRight size={15} />
      </Button>
    </div>
  );
}

export function WorkforceDialog({ id, title, icon, close, submit, saveLabel, error, t, children, size }: {
  id: string;
  title: string;
  icon?: LucideIcon;
  close: () => void;
  submit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
  saveLabel?: string;
  error?: string;
  t: Copy;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const [submitting, setSubmitting] = useState(false);
  return (
    <Dialog fullscreen={false} closeDisabled={submitting} title={title} icon={icon ?? CalendarDays} closeLabel={t('common.close', 'Close')} onClose={close} size={size}
      footer={
        <>
          <Button variant="secondary" type="button" disabled={submitting} onClick={close}>{t('common.cancel', 'Cancel')}</Button>
          <Button type="submit" form={id} disabled={submitting}>{saveLabel ?? t('common.save', 'Save')}</Button>
        </>
      }>
      <form id={id} onSubmit={async event => {
        event.preventDefault();
        if (submitting) return;
        setSubmitting(true);
        try { await submit(event); }
        finally { setSubmitting(false); }
      }} className="space-y-3">
        {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
        {children}
      </form>
    </Dialog>
  );
}

export function DetailActions({ title, icon, badge, actions }: {
  title: string;
  icon: LucideIcon;
  badge?: ReactNode;
  actions: ReactNode;
}) {
  return (
    <Card className="shadow-none" title={title} icon={icon} contentClassName="p-0"
      headerAction={<div className="flex flex-wrap items-center gap-2">{badge}{actions}</div>}>
      {null}
    </Card>
  );
}

