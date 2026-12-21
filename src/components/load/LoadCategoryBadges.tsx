import { useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Layers3 } from 'lucide-react';
import { ui } from '../../i18n';
import { cn } from '../../lib/cn';
import type { TariffCategory } from '../../services/api';
import type { Language, Load } from '../../types';
import { hsSectionIconByIndex, hsSectionIndex, hsSectionToneByIndex } from '../modals/scanFieldRows';

const MAX_CATEGORIES = 3;

type Category = {
  label: string;
  sectionIndex: number;
  codes: string[];
};

function visibleCategories(items: Load['hsCodes'], catalog: TariffCategory[]) {
  const categories = new Map<number, Category>();
  for (const item of items ?? []) {
    const sectionIndex = hsSectionIndex(item.chapterCode || item.code);
    if (sectionIndex < 0) continue;
    const existing = categories.get(sectionIndex);
    if (existing) {
      if (!existing.codes.includes(item.code)) existing.codes.push(item.code);
      continue;
    }
    // Continue scanning for codes belonging to the visible sections, even after the third one.
    const label = catalog[sectionIndex]?.label || item.section;
    if (label && categories.size < MAX_CATEGORIES) {
      categories.set(sectionIndex, { sectionIndex, label, codes: [item.code] });
    }
  }
  return Array.from(categories.values());
}

type LoadCategoryBadgesProps = {
  items: Load['hsCodes'];
  catalog: TariffCategory[];
  lang: Language;
  inTable?: boolean;
};

export function LoadCategoryBadges({ items, catalog, lang, inTable = false }: LoadCategoryBadgesProps) {
  const categories = visibleCategories(items, catalog);
  if (!categories.length && (inTable || !items?.length)) return <span className="text-slate-400">—</span>;

  return (
    <div className={cn(
      'grid min-w-0 auto-cols-fr grid-flow-col gap-1',
      inTable ? 'w-44' : 'w-full',
    )}>
      {categories.length
        ? categories.map(category => (
          <MainCategoryBadge
            key={category.sectionIndex}
            {...category}
            lang={lang}
            compact={inTable && categories.length > 1}
          />
        ))
        : Array.from({ length: Math.min(MAX_CATEGORIES, items?.length ?? 0) }, (_, index) => (
          <span key={index} className="h-6 animate-pulse rounded-full bg-slate-100 dark:bg-slate-800" />
        ))}
    </div>
  );
}

type MainCategoryBadgeProps = Category & { lang: Language; compact: boolean };

const MainCategoryBadge = ({ label, sectionIndex, codes, lang, compact }: MainCategoryBadgeProps) => {
  const badgeRef = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();
  const [tooltip, setTooltip] = useState<{ left: number; top: number; placement: 'above' | 'below' } | null>(null);
  const CategoryIcon = hsSectionIconByIndex(sectionIndex);
  const u = (key: string, fallback: string) => ui(lang, key, fallback);

  const showTooltip = () => {
    const rect = badgeRef.current?.getBoundingClientRect();
    if (!rect) return;
    const halfWidth = 144;
    const viewportPadding = 12;
    const placement = rect.top >= 165 ? 'above' : 'below';
    setTooltip({
      left: Math.min(window.innerWidth - halfWidth - viewportPadding, Math.max(halfWidth + viewportPadding, rect.left + rect.width / 2)),
      top: placement === 'above' ? rect.top - 8 : rect.bottom + 8,
      placement,
    });
  };

  return (
    <>
      <span
        ref={badgeRef}
        role="button"
        tabIndex={0}
        aria-describedby={tooltipId}
        onMouseEnter={showTooltip}
        onMouseLeave={() => setTooltip(null)}
        onFocus={showTooltip}
        onBlur={() => setTooltip(null)}
        onClick={(event) => { event.stopPropagation(); setTooltip((current) => current ? null : current); if (!tooltip) showTooltip(); }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            event.stopPropagation();
            if (tooltip) setTooltip(null); else showTooltip();
          }
        }}
        className={cn(
          'flex min-w-0 max-w-full cursor-pointer items-center rounded-full border py-1 text-[10px] font-bold outline-none transition-all hover:-translate-y-px hover:shadow-sm focus-visible:ring-2 focus-visible:ring-primary/40',
          compact ? 'gap-0.5 px-1' : 'gap-1 px-2',
          hsSectionToneByIndex(sectionIndex)
        )}
      >
        <CategoryIcon className="h-3 w-3 shrink-0" />
        <span className="min-w-0 truncate">{label}</span>
      </span>

      {tooltip && createPortal(
        <span
          id={tooltipId}
          role="tooltip"
          className="pointer-events-none fixed z-[500] w-72 rounded-xl bg-slate-950 px-3 py-2.5 text-left text-white shadow-xl dark:border dark:border-slate-700 dark:bg-slate-800"
          style={{ left: tooltip.left, top: tooltip.top, transform: tooltip.placement === 'above' ? 'translate(-50%, -100%)' : 'translateX(-50%)' }}
        >
          {tooltip.placement === 'above'
            ? <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-slate-950 dark:border-t-slate-800" />
            : <span className="absolute bottom-full left-1/2 -translate-x-1/2 border-4 border-transparent border-b-slate-950 dark:border-b-slate-800" />}
          <span className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-400/15 text-sky-300"><CategoryIcon className="h-4 w-4" /></span>
            <span className="min-w-0">
              <span className="block text-[10px] font-black uppercase tracking-wider text-sky-300">{u('tariffs.categories', 'Main category')}</span>
              <span className="mt-0.5 block text-xs font-semibold leading-4 text-slate-100">{label}</span>
            </span>
          </span>
          <span className="my-2.5 block h-px bg-white/10" />
          <span className="flex items-start gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-violet-400/15 text-violet-300"><Layers3 className="h-3.5 w-3.5" /></span>
            <span className="min-w-0">
              <span className="block text-[9px] font-black uppercase tracking-wider text-slate-500">{u('HS codes', 'HS codes')}</span>
              <span className="mt-1 flex flex-wrap gap-1">{codes.map((code) => <span key={code} className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-200">{code}</span>)}</span>
            </span>
          </span>
        </span>,
        document.body
      )}
    </>
  );
};
