import { Children, useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { cn } from '../../lib/cn';

const arrowClass = 'absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition-colors hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300';

type HorizontalScrollMenuProps = {
  children: ReactNode;
  ariaLabel: string;
  className?: string;
  activeTab?: string;
};

export const HorizontalScrollMenu = ({ children, ariaLabel, className, activeTab }: HorizontalScrollMenuProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: true, right: false });
  const isTabList = activeTab !== undefined;
  const itemCount = Children.count(children);

  const updateEdges = useCallback(() => {
    const element = scrollRef.current;
    if (!element) return;
    const left = element.scrollLeft <= 1;
    const right = element.scrollLeft + element.clientWidth >= element.scrollWidth - 1;
    setEdges(current => current.left === left && current.right === right ? current : { left, right });
  }, []);

  useLayoutEffect(updateEdges, [children, updateEdges]);

  useLayoutEffect(() => {
    const row = scrollRef.current;
    if (!row) return;
    const reveal = () => {
      const selected = activeTab !== undefined && row.querySelector('[aria-selected="true"]');
      if (selected) {
        const viewport = row.getBoundingClientRect();
        const tab = selected.getBoundingClientRect();
        // Keep the selected tab clear of the arrows without scrolling the page.
        const inset = Math.min(40, Math.max(0, (viewport.width - tab.width) / 2));
        if (tab.left < viewport.left + inset) row.scrollLeft += tab.left - viewport.left - inset;
        else if (tab.right > viewport.right - inset) row.scrollLeft += tab.right - viewport.right + inset;
      }
      updateEdges();
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(row);
    return () => observer.disconnect();
  }, [activeTab, itemCount, updateEdges]);

  const scrollBy = (direction: -1 | 1) => {
    const row = scrollRef.current;
    if (!row) return;
    const amount = isTabList ? Math.min(320, row.clientWidth * 0.8) : 320;
    row.scrollBy({ left: direction * amount, behavior: 'smooth' });
  };

  const leftFade = edges.left ? 'black' : 'transparent 24px, black 44px';
  const rightFade = edges.right ? 'black' : 'black calc(100% - 44px), transparent calc(100% - 24px)';

  return (
    <div className={cn('group/scroll relative min-w-0', className)}>
      <div
        ref={scrollRef}
        role={isTabList ? 'tablist' : 'region'}
        aria-label={ariaLabel}
        onScroll={updateEdges}
        className={cn('flex flex-nowrap gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
          isTabList ? 'scroll-px-10 overflow-y-hidden' : 'scroll-smooth pb-1')}
        style={isTabList && (!edges.left || !edges.right)
          ? { maskImage: `linear-gradient(to right, ${leftFade}, ${rightFade})` }
          : undefined}
      >
        {children}
      </div>
      <button
        type="button"
        aria-label="Scroll left"
        disabled={edges.left}
        onClick={() => scrollBy(-1)}
        className={cn(arrowClass, isTabList ? 'left-0' : '-left-9')}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label="Scroll right"
        disabled={edges.right}
        onClick={() => scrollBy(1)}
        className={cn(arrowClass, isTabList ? 'right-0' : '-right-9')}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
};
