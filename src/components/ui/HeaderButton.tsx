import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '../../lib/cn';
import { Button } from './Button';

type HeaderButtonProps = Omit<ComponentPropsWithoutRef<typeof Button>, 'size'> & {
  iconOnly?: boolean;
};

/** Page actions use the same sizing as actions within the view. */
export const HeaderButton = forwardRef<HTMLButtonElement, HeaderButtonProps>(
  ({ iconOnly, variant = 'primary', className, ...props }, ref) => (
    <Button
      ref={ref}
      type="button"
      variant={variant}
      size="sm"
      data-header-button=""
      data-icon-only={iconOnly || undefined}
      className={cn(
        'max-w-[calc(100%+8px)] shrink-0 disabled:cursor-not-allowed',
        variant === 'secondary' && 'text-slate-600 hover:text-primary dark:text-slate-300',
        variant === 'outline' && [
          'text-slate-600 hover:border-slate-300 hover:bg-transparent dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-transparent',
          'aria-pressed:border-primary/40 aria-pressed:bg-primary/10 aria-pressed:text-primary dark:aria-pressed:border-primary/40 dark:aria-pressed:text-primary',
        ],
        iconOnly && 'w-9',
        className,
      )}
      {...props}
    />
  ),
);

HeaderButton.displayName = 'HeaderButton';
