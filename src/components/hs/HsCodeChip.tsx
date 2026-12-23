import { IconTile } from '../ui/IconTile';
import { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Layers3, X } from 'lucide-react';
import type { HsCodeMatch } from '../../services/api';
import { ui } from '../../i18n';
import { cn } from '../../lib/cn';
import type { Language } from '../../types';
import { hsSectionIconByIndex, hsSectionIndex } from '../modals/scanFieldRows';
import { hsPillClass } from './hsPill';

type HsCodeChipProps = {
  item: HsCodeMatch;
  lang?: Language;
  variant?: 'selection' | 'category';
  onRemove?: () => void;
  removeTitle?: string;
};

type TooltipPosition = {
  left: number;
  top: number;
  placement: 'above' | 'below';
};

export const HsCodeChip = ({
  item,
  lang,
  onRemove,
  variant = onRemove ? 'selection' : 'category',
  removeTitle = 'Remove HS code',
}: HsCodeChipProps) => {
  const u = (key: string, fallback: string) => ui(lang, key, fallback);
  const chipRef = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();
  const [tooltipPosition, setTooltipPosition] = useState<TooltipPosition | null>(null);
  const sectionIndex = hsSectionIndex(item.chapterCode || item.code);
  const SectionIcon = hsSectionIconByIndex(sectionIndex);
  const category = item.chapterName || item.headingName || item.section || '';
  const label = variant === 'selection' ? item.name || item.description || category : category;
  const description = item.description || item.name;
  const parentCategory = item.section && item.section !== category ? item.section : '';
  const hierarchyParts = (item.fullName || '').split('>>>').map((part) => part.trim()).filter(Boolean);
  const leafNames = new Set([item.name, item.description].map((value) => value?.trim()).filter(Boolean));
  const hierarchyParents = hierarchyParts.length > 0 && leafNames.has(hierarchyParts[hierarchyParts.length - 1])
    ? hierarchyParts.slice(0, -1)
    : hierarchyParts;
  const parents = hierarchyParents.length > 0
    ? hierarchyParents
    : [parentCategory, category].filter((value, index, values) => Boolean(value) && values.indexOf(value) === index);
  const hasTooltip = Boolean(description || parents.length > 0 || (variant === 'selection' && item.code));

  const showTooltip = () => {
    if (!hasTooltip || !chipRef.current) return;
    const rect = chipRef.current.getBoundingClientRect();
    const halfWidth = 144;
    const viewportPadding = 12;
    const placement = rect.top >= window.innerHeight - rect.bottom ? 'above' : 'below';

    setTooltipPosition({
      left: Math.min(window.innerWidth - halfWidth - viewportPadding, Math.max(halfWidth + viewportPadding, rect.left + rect.width / 2)),
      top: placement === 'above' ? rect.top - 8 : rect.bottom + 8,
      placement,
    });
  };

  const toggleTooltip = () => {
    if (tooltipPosition) {
      setTooltipPosition(null);
      return;
    }
    showTooltip();
  };

  return (
    <>
      <span
        ref={chipRef}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') showTooltip();
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') setTooltipPosition(null);
        }}
        className={variant === 'selection'
          ? cn(hsPillClass(sectionIndex), 'h-6 w-48 shrink-0 py-0 text-[11px]', onRemove && 'pr-1')
          : 'inline-flex max-w-[240px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary transition-all hover:-translate-y-px hover:border-primary/45 hover:bg-primary/15 hover:shadow-sm'}
      >
        <span
          role={hasTooltip ? 'button' : undefined}
          tabIndex={hasTooltip ? 0 : undefined}
          aria-describedby={tooltipPosition ? tooltipId : undefined}
          onFocus={(event) => {
            if (event.currentTarget.matches(':focus-visible')) showTooltip();
          }}
          onBlur={() => setTooltipPosition(null)}
          onClick={toggleTooltip}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && tooltipPosition) {
              event.preventDefault();
              event.stopPropagation();
              setTooltipPosition(null);
            } else if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              toggleTooltip();
            }
          }}
          className="flex min-w-0 flex-1 items-center gap-[inherit] rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <SectionIcon className="size-3.5 shrink-0" />
          <span className="min-w-0 truncate">
            {item.code}
            {label && <span className="font-normal"> · {label}</span>}
          </span>
        </span>
        {onRemove && (
          <button
            type="button"
            aria-label={`${removeTitle} ${item.code}`}
            onClick={onRemove}
            title={removeTitle}
            className="grid size-5 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-current/10"
          >
            <X className="size-3" />
          </button>
        )}
      </span>

      {tooltipPosition && createPortal(
        <span
          id={tooltipId}
          role="tooltip"
          className="pointer-events-none fixed z-[500] w-72 rounded-xl bg-slate-950 px-3 py-2.5 text-left text-white shadow-xl dark:border dark:border-slate-700 dark:bg-slate-800"
          style={{
            left: tooltipPosition.left,
            top: tooltipPosition.top,
            transform: tooltipPosition.placement === 'above' ? 'translate(-50%, -100%)' : 'translateX(-50%)',
          }}
        >
          {tooltipPosition.placement === 'above' ? (
            <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-slate-950 dark:border-t-slate-800" />
          ) : (
            <span className="absolute bottom-full left-1/2 -translate-x-1/2 border-4 border-transparent border-b-slate-950 dark:border-b-slate-800" />
          )}
          <span className="flex items-center gap-2">
            <IconTile className="size-7 bg-sky-400/15 text-sky-300">
              <SectionIcon className="h-4 w-4" />
            </IconTile>
            <span>
              <span className="block text-[10px] font-black uppercase tracking-wider text-sky-300">HS {item.code}</span>
              <span className="mt-0.5 block text-[10px] font-medium text-slate-400">{u('hsChip.classification', 'Customs tariff classification')}</span>
            </span>
          </span>
          {parents.length > 0 && <span className="my-2.5 block h-px bg-white/10" />}
          {parents.map((parent, index) => {
            const ParentIcon = index === 0 ? Layers3 : SectionIcon;
            const label = index === 0
              ? u('hsChip.parent', 'Parent section')
              : index === 1
                ? u('hsChip.category', 'Category')
                : u('hsChip.parentCategory', 'Parent category');
            return (
              <span key={`${parent}-${index}`} className={cn('flex items-center gap-2', index > 0 && 'mt-2')}>
                <IconTile className={cn('rounded-md', index === 0 ? 'bg-violet-400/15 text-violet-300' : 'bg-sky-400/15 text-sky-300')}>
                  <ParentIcon className="h-3.5 w-3.5" />
                </IconTile>
                <span className="min-w-0">
                  <span className="block text-[9px] font-black uppercase tracking-wider text-slate-500">{label}</span>
                  <span className="block text-[11px] font-semibold leading-4 text-slate-200">{parent}</span>
                </span>
              </span>
            );
          })}
          {description && (
            <span className={cn('block text-xs font-bold leading-5 text-white', parents.length > 0 ? 'mt-2 border-t border-white/10 pt-2' : 'mt-2')}>
              {description}
            </span>
          )}
        </span>,
        document.body
      )}
    </>
  );
};
