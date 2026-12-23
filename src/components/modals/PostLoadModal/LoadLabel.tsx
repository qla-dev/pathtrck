import { Sparkles } from 'lucide-react';
import { Label } from '../AddWarehouseModal/fields';

export function LoadLabel({
  children,
  ai,
  title,
  question,
  onReprefill,
  required,
}: {
  children: string;
  ai?: boolean;
  title?: string;
  question?: string | null;
  onReprefill?: () => void;
  required?: boolean;
}) {
  return (
    <Label required={required}>
      {ai ? (
        <button
          type="button"
          title={title}
          onClick={onReprefill}
          className="inline-flex cursor-pointer items-center gap-1 text-primary"
        >
          {children}
          <Sparkles className="h-3 w-3 shrink-0" />
        </button>
      ) : (
        <span title={question || undefined}>{children}</span>
      )}
    </Label>
  );
}
