import type { LucideIcon } from 'lucide-react';
import { Label } from '../modals/AddWarehouseModal/fields';

type Condition = { title: string; description?: string; icon?: LucideIcon; checked: boolean; toggle: () => void };

export function VerificationConditions({ title, hint, items, disabled }: {
  title: string; hint: string; items: Condition[]; disabled?: boolean;
}) {
  return (
    <fieldset className="space-y-2">
      <legend><Label>{title}</Label></legend>
      <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map(({ title, icon: Icon, description, checked, toggle }) => (
          <label key={title} className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={checked} disabled={disabled} onChange={toggle} className="mt-1 size-4 accent-primary" />
            {Icon && <Icon className="mt-0.5 size-4 shrink-0 text-primary" />}
            <span>
              {title}
              {description && <span className="block text-xs text-slate-500 dark:text-slate-400">{description}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
