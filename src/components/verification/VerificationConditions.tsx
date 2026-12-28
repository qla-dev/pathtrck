import type { LucideIcon } from 'lucide-react';
import { ProfileToggle } from '../views/profile/ProfileForm';

type Condition = {
  title: string;
  description: string;
  icon: LucideIcon;
  checked: boolean;
  toggle: (checked: boolean) => void;
};

export function VerificationConditions({ title, hint, items, disabled }: {
  title: string; hint: string; items: Condition[]; disabled?: boolean;
}) {
  if (!items.length) return null;
  return (
    <fieldset aria-label={title} className="min-w-0">
      <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
        {items.map(({ title, icon, description, checked, toggle }) => (
          <div key={title} className="py-4 first:pt-0 last:pb-0">
            <ProfileToggle icon={icon} title={title} hint={description}
              checked={checked} disabled={disabled} onChange={toggle} />
          </div>
        ))}
      </div>
    </fieldset>
  );
}
