import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { cn } from '../../lib/cn';
import { Button } from './Button';

type HeaderButtonProps = Omit<ComponentPropsWithoutRef<typeof Button>, 'size'> & {
  iconOnly?: boolean;
};

/** Page actions share a 36px target with the controls on the freight exchange. */
export const HeaderButton = forwardRef<HTMLButtonElement, HeaderButtonProps>(
  ({ iconOnly, variant = 'primary', className, ...props }, ref) => (
    <Button
      ref={ref}
      type="button"
      variant={variant}
      size="sm"
      className={cn(
        'inline-flex h-9 max-w-full shrink-0 gap-1 rounded-xl px-2 py-0 text-xs font-bold disabled:cursor-not-allowed sm:gap-1.5 sm:px-2.5 [&>svg]:size-4 [&>svg]:shrink-0',
        // Match the 28px fill of a selected segment without reducing the hit area.
        variant === 'primary' && 'border-4 border-transparent bg-clip-padding px-2 shadow-none sm:px-2',
        variant === 'secondary' && 'text-slate-600 hover:text-primary dark:text-slate-300',
        variant === 'outline' && [
          'text-slate-600 hover:border-slate-300 hover:bg-transparent dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-transparent',
          'aria-pressed:border-primary/40 aria-pressed:bg-primary/10 aria-pressed:text-primary dark:aria-pressed:border-primary/40 dark:aria-pressed:text-primary',
        ],
        iconOnly && 'w-9 px-0 sm:px-0',
        className,
      )}
      {...props}
    />
  ),
);

HeaderButton.displayName = 'HeaderButton';
