import { cn } from '../../lib/cn';
import { hsSectionToneByIndex } from '../modals/scanFieldRows';

/** Shared by the load exchange and the HS code picker. */
export const hsPillClass = (sectionIndex: number, compact = false) =>
  cn(
    'flex min-w-0 max-w-full cursor-pointer items-center rounded-full border py-1 text-[10px] font-bold outline-none transition-all hover:-translate-y-px hover:shadow-sm focus-visible:ring-2 focus-visible:ring-primary/40',
    compact ? 'gap-0.5 px-1' : 'gap-1 px-2',
    hsSectionToneByIndex(sectionIndex)
  );
