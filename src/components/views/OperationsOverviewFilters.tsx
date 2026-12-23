import { useState } from 'react';
import {
  ArrowRightCircle, Banknote, CalendarClock, CircleCheck, FileWarning, Hash,
  Layers, ListChecks, RotateCcw, Search, Truck, UserRound, type LucideIcon,
} from 'lucide-react';
import { ui } from '../../i18n';
import { TextField } from '../modals/AddWarehouseModal/fields';
import { Button } from '../ui/Button';
import { FilterDropdownRow, filterLabelWithCount, type FilterDropdown } from '../ui/FilterDropdownRow';
import { FilterOptionList } from '../ui/FilterOptionList';
import { documentCopy, useOpsCopy } from './opsCopy';

type Group = 'mode' | 'owner' | 'status' | 'phase' | 'due' | 'payment' | 'documents';
type Option = { id: string; label: string; icon?: LucideIcon };
type OverviewFilters = {
  search: string;
  task: string;
  action: string;
  selected: Record<Group, string[]>;
};

export const emptyOverviewFilters: OverviewFilters = {
  search: '', task: '', action: '',
  selected: { mode: [], owner: [], status: [], phase: [], due: [], payment: [], documents: [] },
};

type Props = {
  filters: OverviewFilters;
  onChange: (next: OverviewFilters) => void;
  options: Record<Group, Option[]>;
  count: number;
  onSearch: () => void;
};

function Options({ title, icon, options, selected, onToggle }: {
  title: string; icon: LucideIcon; options: Option[]; selected: string[]; onToggle: (id: string) => void;
}) {
  const { lang, t } = useOpsCopy();
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const matches = term ? options.filter(option => option.label.toLowerCase().includes(term)) : options;
  return (
    <>
      {options.length > 7 && (
        <TextField type="search" icon={Search} className="mb-1 text-xs" value={query}
          aria-label={title} placeholder={ui(lang, 'feed.filterBar.search', 'Search')}
          onChange={event => setQuery(event.target.value)} />
      )}
      {matches.length ? (
        <FilterOptionList label={title} options={matches} selectedIds={selected} onToggle={onToggle} fallbackIcon={icon} />
      ) : <p className="p-2 text-xs text-slate-500">{t('Nema stavki.')}</p>}
    </>
  );
}

export function OperationsOverviewFilters({ filters, onChange, options, count, onSearch }: Props) {
  const { lang, t } = useOpsCopy();
  const copy = documentCopy(lang);
  const reset = () => onChange(emptyOverviewFilters);
  const { selected } = filters;
  const active = !!(filters.search.trim() || filters.task.trim() || filters.action.trim()) ||
    Object.values(selected).some(ids => ids.length > 0);
  const all = ui(lang, 'feed.exchangeFilters.all', 'All');
  const plural = new Intl.PluralRules(lang).select(count);
  const unit = copy(plural === 'one' ? 'stavka' : plural === 'few' ? 'stavke' : 'stavki',
    count === 1 ? 'item' : 'items', count === 1 ? 'Eintrag' : 'Einträge');

  const dropdown = (id: Group, title: string, icon: LucideIcon): FilterDropdown => {
    const ids = selected[id];
    const update = (next: string[]) => onChange({ ...filters, selected: { ...selected, [id]: next } });
    return {
      id, title, icon, label: filterLabelWithCount(title, ids.length), isActive: ids.length > 0,
      onClear: () => update([]),
      content: <Options key={id} title={title} icon={icon} options={options[id]} selected={ids}
        onToggle={value => update(ids.includes(value) ? ids.filter(item => item !== value) : [...ids, value])} />,
    };
  };

  const pills: FilterDropdown[] = [
    { id: 'all', label: all, title: all, icon: Layers, isActive: !active, content: null },
    dropdown('mode', ui(lang, 'feed.exchangeFilters.transport', 'Transport'), Truck),
    dropdown('owner', copy('Odgovorna osoba', 'Assignee', 'Zuständige Person'), UserRound),
    dropdown('status', t('Status'), CircleCheck),
    dropdown('phase', copy('Faza', 'Stage', 'Phase'), ListChecks),
    dropdown('due', copy('Rok', 'Due date', 'Frist'), CalendarClock),
    dropdown('payment', copy('Naplata', 'Payment', 'Zahlung'), Banknote),
    dropdown('documents', t('Dokumenti'), FileWarning),
  ];

  const field = (key: 'search' | 'task' | 'action', label: string, placeholder: string, icon: LucideIcon) => (
    <label className="col-span-2 block min-w-0 flex-1 sm:col-span-1 sm:first:col-span-2">
      <TextField type="search" icon={icon} aria-label={label} placeholder={placeholder} value={filters[key]} className="placeholder:text-xs"
        onChange={event => onChange({ ...filters, [key]: event.target.value })} />
    </label>
  );

  return (
    <div className="min-w-0 space-y-2">
      <form role="search" className="grid grid-cols-2 items-end gap-2 lg:flex"
        onSubmit={event => { event.preventDefault(); onSearch(); }}>
        {field('search', copy('Pretraga operative', 'Search operations', 'Vorgangssuche'),
          copy('Pretraga naloga…', 'Search orders…', 'Aufträge suchen…'), Hash)}
        {field('task', copy('Faza / stavka', 'Stage / task', 'Phase / Aufgabe'),
          copy('Pretraga faze ili stavke…', 'Search stages and tasks…', 'Phasen und Aufgaben suchen…'), Search)}
        {field('action', copy('Naredna radnja', 'Next action', 'Nächste Aktion'),
          copy('Pretraga naredne radnje…', 'Search next actions…', 'Nächste Aktionen suchen…'), ArrowRightCircle)}
        <Button type="submit" size="sm" className="h-9 shrink-0 rounded-lg px-4 font-bold shadow-none">
          {ui(lang, 'feed.filterBar.search', 'Search')}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={reset}
          className="h-9 shrink-0 gap-1.5 whitespace-nowrap rounded-lg font-semibold text-slate-600 hover:border-primary/40 hover:text-primary dark:text-slate-200">
          <RotateCcw className="size-4" />{ui(lang, 'legacy.sidebarFilter.resetFilters', 'Reset filters')}
        </Button>
      </form>
      <div className="flex items-center gap-2">
        {/* Keep the pill edges aligned with the section spacing despite the scroll row's py-1. */}
        <div className="-my-1 min-w-0 flex-1"><FilterDropdownRow lang={lang} pills={pills} onClear={reset} /></div>
        <span role="status" className="shrink-0 text-xs tabular-nums text-slate-500 dark:text-slate-400">
          {count} {unit}
        </span>
      </div>
    </div>
  );
}
