import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronLeft, ChevronRight, CircleUserRound, Plus, Search } from 'lucide-react';
import type { BusinessWorkspace } from '../../services/api';
import { cn } from '../../lib/cn';
import { workspaceText } from './workspaceCopy';
import { TextField } from '../modals/AddWarehouseModal/fields';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { useWorkspace } from './useWorkspace';

function useLabels() {
  const { lang } = useWorkspace();
  return (key: Parameters<typeof workspaceText>[1]) => workspaceText(lang, key);
}

function WorkspaceAvatar({ item, large = false }: { item?: BusinessWorkspace; large?: boolean }) {
  const { user } = useWorkspace();
  const [broken, setBroken] = useState<string>();
  const personal = !item || item.personal;
  const logo = personal ? user?.avatar_url : item.logo_url;
  const name = personal ? user?.name : item.name;
  const initials = name?.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  return <span aria-hidden className={cn(
    'flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 font-bold text-primary',
    large ? 'size-16 text-xl' : 'size-8 text-xs',
  )}>
    {logo && logo !== broken
      ? <img src={logo} alt="" onError={() => setBroken(logo)}
          className={cn('size-full', personal ? 'object-cover' : 'bg-white object-contain')} />
      : initials || <CircleUserRound className="size-4" />}
  </span>;
}

export function WorkspaceIdentity({ expanded }: { expanded: boolean }) {
  const { active, displayName } = useWorkspace();
  const t = useLabels();
  return <>
    <WorkspaceAvatar item={active} />
    {expanded && <span className="min-w-0 flex-1 text-left leading-tight">
      <span className="block truncate text-sm font-semibold" title={displayName}>{displayName}</span>
      <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
        {active?.membership_role === 'finance' ? t('accountant') : active && !active.personal ? t('company') : t('personal')}
      </span>
    </span>}
  </>;
}

export function WorkspaceSwitcher({ children, onJoin }: { children: ReactNode; onJoin: () => void }) {
  const { items, active, user, select, name } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const trigger = useRef<HTMLButtonElement>(null);
  const flyout = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const row = trigger.current;
    const panel = flyout.current;
    if (!open || !row || !panel) return;

    // Align the desktop panel with the workspace row and keep its top in the viewport.
    // On mobile the panel stays in normal flow and replaces the account actions.
    const position = () => {
      const { top, height } = row.getBoundingClientRect();
      panel.style.top = `${Math.max(12 - top, height - panel.offsetHeight)}px`;
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(row);
    observer.observe(panel);
    window.addEventListener('resize', position);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', position);
    };
  }, [open]);

  const t = useLabels();
  const matches = items.filter(item => name(item).toLowerCase().includes(query.trim().toLowerCase()));
  const close = () => { setOpen(false); setQuery(''); };
  const back = () => { close(); trigger.current?.focus(); };

  return <>
    <div className={cn('relative mb-1.5 border-b border-slate-200 pb-1.5 dark:border-slate-800',
        open && 'max-md:mb-0 max-md:border-0 max-md:pb-0')}
      onMouseLeave={event => { if (!event.currentTarget.contains(document.activeElement)) close(); }}
      onKeyDown={event => {
        if (open && (event.key === 'Escape' || (event.key === 'ArrowLeft' && !(event.target instanceof HTMLInputElement)))) {
          event.stopPropagation();
          back();
        }
      }}>
      <button type="button" ref={trigger} aria-haspopup="menu" aria-expanded={open}
        onMouseEnter={() => { if (window.matchMedia('(hover: hover) and (min-width: 768px)').matches) setOpen(true); }}
        onClick={event => { event.stopPropagation(); setOpen(true); }}
        onKeyDown={event => { if (event.key === 'ArrowRight') setOpen(true); }}
        className={cn('flex w-full cursor-pointer items-center gap-2.5 rounded-xl p-2 hover:bg-slate-100 dark:hover:bg-slate-800',
          open && 'bg-slate-100 max-md:hidden dark:bg-slate-800')}>
        <WorkspaceIdentity expanded />
        <ChevronRight className="size-4 shrink-0 text-slate-400" />
      </button>
      {open && <div ref={flyout} role="menu" aria-label={t('search')}
        className="z-20 md:absolute md:left-full md:w-[21.5rem] md:pl-4">
        <div className="flex max-h-[calc(100dvh-6rem)] flex-col text-sm md:rounded-2xl md:border md:border-slate-200 md:bg-white md:p-2 md:shadow-xl md:dark:border-slate-800 md:dark:bg-slate-900">
          <button type="button" onClick={event => { event.stopPropagation(); back(); }}
            className="flex items-center gap-1 rounded-lg p-2 font-medium md:hidden">
            <ChevronLeft className="size-4" />{t('back')}
          </button>
          <div className="flex items-center gap-2.5 px-2.5 py-2 text-slate-500 dark:text-slate-400">
            <CircleUserRound className="size-4 shrink-0" /><span className="truncate">{user?.email || user?.username}</span>
          </div>
          {items.length > 7 && <div className="mb-1" onClick={event => event.stopPropagation()}>
            <TextField icon={Search} aria-label={t('search')} placeholder={t('search')} value={query}
              onChange={event => setQuery(event.target.value)} />
          </div>}
          <div className="min-h-0 overflow-y-auto">
            {matches.map(item => <button key={item.id} type="button" role="menuitemradio"
              aria-checked={item.id === active?.id} onClick={() => select(item)}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl p-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800">
              <WorkspaceAvatar item={item} />
              <span className="min-w-0 flex-1 break-words">{name(item)}
                {item.membership_role === 'finance' && <span className="block text-xs text-slate-500">{t('accountant')}</span>}
              </span>
              {item.id === active?.id && <Check className="size-4 shrink-0 text-primary" />}
            </button>)}
            {!matches.length && <p className="p-3 text-slate-500">{t('empty')}</p>}
            <div className="mt-1 border-t border-slate-200 pt-1 dark:border-slate-800">
              <Button type="button" variant="ghost" aria-haspopup="dialog" className="w-full justify-start gap-2" onClick={onJoin}>
                <Plus className="size-4" />{t('join')}
              </Button>
            </div>
          </div>
        </div>
      </div>}
    </div>
    <div className={cn('max-h-[calc(100dvh-10rem)] overflow-y-auto', open && 'max-md:hidden')}>
      {children}
    </div>
  </>;
}

export function WorkspaceLoader({ onLogout, logoutLabel }: { onLogout: () => void; logoutLabel: string }) {
  const { switching, failed, name, refresh } = useWorkspace();
  const t = useLabels();
  return <div className="flex min-h-dvh items-center justify-center bg-slate-50 p-6 text-slate-900 dark:bg-slate-950 dark:text-white">
    {failed ? <div className="space-y-4">
      <Notice tone="bad">{t('error')}</Notice>
      <div className="flex gap-2">
        <Button onClick={() => void refresh()}>{t('retry')}</Button>
        <Button variant="outline" onClick={onLogout}>{logoutLabel}</Button>
      </div>
    </div> : <div role="status" className="flex max-w-md flex-col items-center text-center">
      <div className="relative grid size-20 place-items-center">
        <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-primary/15 border-t-primary motion-reduce:animate-none" />
        {switching && <WorkspaceAvatar item={switching} large />}
      </div>
      {switching && <>
        <span className="mt-5 text-sm text-slate-500 dark:text-slate-400">{t('switching')}</span>
        <strong className="mt-1 max-w-full break-words text-xl">{name(switching)}</strong>
      </>}
    </div>}
  </div>;
}
