import type { ComponentPropsWithoutRef } from 'react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '../../lib/cn';
import { Button } from './Button';

type TableActionButtonProps = Omit<ComponentPropsWithoutRef<typeof Button>, 'children' | 'size' | 'variant'> & {
  icon: LucideIcon;
  label: string;
};

export function TableActionButton({ icon: Icon, label, className, ...props }: TableActionButtonProps) {
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className={cn('shrink-0 gap-1.5 whitespace-nowrap disabled:cursor-not-allowed max-sm:px-2', className)}
      {...props}
    >
      <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      {label}
    </Button>
  );
}
