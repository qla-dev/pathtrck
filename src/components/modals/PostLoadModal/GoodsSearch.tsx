import { useId, useRef } from 'react';
import { ChevronRight, Loader2, Search } from 'lucide-react';
import { HsCodeChip } from '../../hs/HsCodeChip';
import { FilterOptionList } from '../../ui/FilterOptionList';
import { TextField } from '../AddWarehouseModal/fields';
import { hsSectionIcon } from '../scanFieldRows';
import type { PostLoadForm } from './usePostLoad';

// Both loads and load drafts accept up to 20 codes.
const MAX_HS_CODES = 20;

export function GoodsSearch({ form }: { form: PostLoadForm }) {
  const {
    u,
    draft,
    lang,
    fieldLabel,
    hsSearchRef,
    hsQuery,
    setHsQuery,
    hsSearching,
    hsSuggestions,
    searchHsCatalog,
    toggleHsCode,
    removeHsCode,
    invalidFields,
  } = form;
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const codes = draft.hsCodes;
  const selected = codes.map((item) => item.code);
  const label = u('postLoadModal.cargoName', '');
  const open = hsSuggestions.length > 0;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        {fieldLabel('goodsType', 'postLoadModal.cargoName')}
        {codes.length > 0 && (
          <span className="shrink-0 text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
            {codes.length} / {MAX_HS_CODES}
          </span>
        )}
      </div>
      <div
        ref={hsSearchRef}
        className="relative"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setHsQuery('');
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && (open || hsQuery)) {
            event.preventDefault();
            event.stopPropagation();
            setHsQuery('');
            input.current?.focus();
          }
          if (!open || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
          event.preventDefault();
          const options = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]:enabled'));
          const index = options.indexOf(event.target as HTMLButtonElement);
          const next = event.key === 'ArrowDown' ? index + 1 : index < 0 ? options.length - 1 : index - 1;
          (options[next] ?? input.current)?.focus();
        }}
      >
        <TextField
          ref={input}
          role="combobox"
          autoComplete="off"
          aria-label={label}
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={open ? listId : undefined}
          invalid={invalidFields.has('goodsType')}
          icon={Search}
          chips={codes.map((item) => (
            <HsCodeChip
              key={item.code}
              item={item}
              lang={lang}
              removeTitle={u('Remove HS code', '')}
              onRemove={() => {
                removeHsCode(item.code);
                input.current?.focus();
              }}
            />
          ))}
          placeholder={codes.length ? '' : u('postLoadModal.cargoNamePlaceholder', '')}
          className={hsSearching ? 'pr-8' : undefined}
          value={hsQuery}
          onChange={(event) => setHsQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Enter') {
              event.preventDefault();
              if (hsQuery.trim()) void searchHsCatalog();
            } else if (event.key === 'Backspace' && !hsQuery && codes.length) {
              event.preventDefault();
              removeHsCode(codes[codes.length - 1].code);
            }
          }}
        />
        {hsSearching && <Loader2 className="pointer-events-none absolute bottom-2.5 right-2 size-4 animate-spin text-primary" />}
        {open && (
          <div
            className="absolute z-10 mt-1 w-full rounded-xl border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
            onMouseDown={(event) => event.preventDefault()}
          >
            <FilterOptionList
              id={listId}
              label={label}
              selectedIds={selected}
              options={hsSuggestions.map((item, index) => ({
                id: item.selectable === false ? `group-${item.catalogId ?? index}` : item.code,
                disabled: item.selectable === false || (codes.length >= MAX_HS_CODES && !selected.includes(item.code)),
                icon: item.selectable === false ? ChevronRight : hsSectionIcon(item.chapterCode || item.code),
                depth: Math.min(8, Math.max(0, item.depth ?? 0)),
                label: (
                  <>
                    {item.code && <span className="mr-2 inline-block font-mono font-bold">{item.code}</span>}
                    {item.name || item.description}
                  </>
                ),
              }))}
              onToggle={(code) => {
                const item = hsSuggestions.find((match) => match.selectable !== false && match.code === code);
                if (item) toggleHsCode(item);
                input.current?.focus({ preventScroll: true });
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
